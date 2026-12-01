# Logging Framework — log4j2, BareTail & Security Logging

> **Warning:**
>
> #### Workshop - Logging Framework
>
> Watch the server's logs live, the way BareTail does on Windows, and switch on a focused log of every login, good and bad, without restarting anything. Then switch it off again.
>
> **What you'll do**
>
> * Follow `pentaho.log` and the access log live with `tail -F` and `less +F`
> * Read how `log4j2.xml` routes a logger to a file
> * Send Spring Security's authentication messages to their own `security.log`
> * Log a failed and a successful login, and read both
>
> **Prerequisites:** [Configure Log File Rotation (log4j2)](../16-server-log-rotation/guide.md), and [Identifying & Reproducing Issues](../35-support-identifying-issues/guide.md)
>
> **Estimated time:** 20 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### BareTail on Linux is tail -F
>
> BareTail is a Windows tool that shows a log file as it grows. On Linux the same is built in. `tail -F` follows a file, and keeps following when log4j2 rolls it over and starts a new one. `less +F` follows too; `Ctrl+C` then lets you scroll and search (`/ERROR`), and `F` follows again.

:::: tabs

### 1. Follow the Logs Live

1. In one terminal, follow the platform log and the access log together:

```bash
cd /opt/pentaho/server/pentaho-server/tomcat/logs
tail -F pentaho.log localhost_access.$(date +%F).log
```

2. In the browser, log in to the User Console and open **Browse Files**. Watch the terminal.

> **Success:** Checkpoint: lines appear under `==> localhost_access.<date>.log <==` for each request (a `POST /pentaho/j_spring_security_check`, then `GET` requests), a little after you make them; `pentaho.log` stays quiet, because the platform logs only errors.

<div align="center">
<figure>
<img src="../_assets/images/adm-35-tail.png" alt="Terminal: tail -F showing the end of pentaho.log and the access log under their ==&gt; file &lt;== headers" width="800">
<figcaption>Following two logs at once</figcaption>
</figure>
</div>

3. Press `Ctrl+C`. Open the platform log in `less`, follow it, then stop following and search:

```bash
less +F pentaho.log
```

Press `Ctrl+C`, type `/ERROR` and press `Enter` to find the first error, `n` for the next, `F` to follow again and `q` to quit.

> **Under the hood:**
>
> #### The access log is buffered
>
> Tomcat's access log valve collects lines in memory and writes them in batches, so a request can take a few seconds to appear. `pentaho.log` is written straight away, but only for messages at or above each logger's level: the root logger is `ERROR`, so a healthy server writes almost nothing.
>
> **Why it matters:** an empty `pentaho.log` is good news, and a delayed access log line is not a missing request.

### 2. Read How log4j2 Routes a Message

1. Print the active parts of `log4j2.xml` that decide where a message goes, with the commented-out examples left out:

```bash
X=/opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/classes/log4j2.xml
python3 - "$X" <<'PY'
import re, sys
x = re.sub(r"<!--.*?-->", "", open(sys.argv[1]).read(), flags=re.S)
print("appenders:", re.findall(r'<(?:RollingFile|Console) name="([^"]+)"', x))
print("org.* loggers:", re.findall(r'<Logger name="(org\.(?:pentaho|springframework))" level="(\w+)"', x))
print("root:", re.findall(r'<Root level="(\w+)"', x), re.findall(r'<Root.*?</Root>', x, re.S)[0].count("appender-ref"), "appenders")
PY
```

> **Success:** Checkpoint: `appenders: ['PENTAHOFILE', 'pdi-execution-appender', 'license-execution-appender', 'PENTAHOCONSOLE']`, `org.* loggers: [('org.springframework', 'ERROR'), ('org.pentaho', 'ERROR')]` and `root: ['ERROR'] 2 appenders`. The file also holds commented-out appenders for Mondrian, Analyzer and session data access, ready to switch on.

<div align="center">
<figure>
<img src="../_assets/images/adm-35-routing.png" alt="Terminal: appenders PENTAHOFILE, pdi-execution-appender, license-execution-appender, PENTAHOCONSOLE; org.springframework and org.pentaho at ERROR; root ERROR with 2 appenders" width="800">
<figcaption>What log4j2.xml routes, with the commented examples left out</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Loggers, levels, appenders and additivity
>
> Every message has a logger name, usually the Java class that wrote it. log4j2 finds the most specific `<Logger>` whose name is a prefix of it, checks the level, and passes the message to that logger's appenders, then (unless `additivity="false"`) to its parents' up to the `Root`. So one `<Logger name="org.springframework.security.authentication" level="DEBUG" additivity="false">` with its own appender sends exactly those messages to exactly one file.
>
> **Why it matters:** you can switch on detail for one component without drowning `pentaho.log`.

<div align="center">
<figure>
<img src="../_assets/images/log4j2-routing.png" alt="Diagram: a message, with a logger name and a level, is matched to the most specific logger. org.pentaho.di.job.Job (INFO) writes to pdi-execution-appender, logs/pdi.log; com.pentaho.dsc.elm (INFO) to license-execution-appender, logs/license.log; org.pentaho and org.springframework (ERROR) have no appender of their own and pass up to Root (ERROR), which writes to PENTAHOFILE, logs/pentaho.log, and PENTAHOCONSOLE, the console" width="800">
<figcaption>How the shipped log4j2.xml routes a message</figcaption>
</figure>
</div>

### 3. Log Every Login

1. Keep a copy of `log4j2.xml`, and open it:

```bash
X=/opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/classes/log4j2.xml
sudo -u pentaho cp "$X" "$X.before-security-logging"
sudo nano "$X"
```

2. Inside `<Appenders>`, just before `</Appenders>`, add an appender:

```xml
<RollingFile name="SECURITYLOG" fileName="../logs/security.log" filePattern="../logs/security.log.%i">
    <PatternLayout>
        <Pattern>%d %-5p [%c] %m%n</Pattern>
    </PatternLayout>
    <Policies>
        <SizeBasedTriggeringPolicy size="10 MB" />
    </Policies>
    <DefaultRolloverStrategy max="3" />
</RollingFile>
```

3. Inside `<Loggers>`, just after `<Loggers>`, add two loggers, and save the file:

```xml
<Logger name="org.springframework.security.web.authentication" level="DEBUG" additivity="false">
    <appender-ref ref="SECURITYLOG"/>
</Logger>
<Logger name="org.springframework.security.authentication" level="DEBUG" additivity="false">
    <appender-ref ref="SECURITYLOG"/>
</Logger>
```

4. Wait 40 seconds for log4j2 to read the file, then log in once with a wrong password and once correctly:

```bash
sleep 40
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' -d 'j_username=admin&j_password=wrong' http://localhost:8080/pentaho/j_spring_security_check
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' -d 'j_username=analyst1&j_password=Analyst%232026' http://localhost:8080/pentaho/j_spring_security_check
```

> **Success:** Checkpoint: `302 http://localhost:8080/pentaho/Login?login_error=1` for the wrong password, and `302 http://localhost:8080/pentaho/Home` for the right one.

5. Read the new log:

```bash
cut -c1-200 /opt/pentaho/server/pentaho-server/tomcat/logs/security.log
```

> **Success:** Checkpoint: for `admin`, `DEBUG ... DaoAuthenticationProvider] Failed to authenticate since password does not match stored value` and `Authentication failed with provider DaoAuthenticationProvider since Bad credentials`, then a `WARN ... LoggerListener] Authentication event ...: admin; details: WebAuthenticationDetails [RemoteIpAddress=...`; for `analyst1`, `Authenticated user` and its own authentication events.

<div align="center">
<figure>
<img src="../_assets/images/adm-35-security-log.png" alt="Terminal: security.log lines: Failed to authenticate since password does not match stored value, Bad credentials, and the authentication events with user and address" width="800">
<figcaption>Every login attempt, in security.log</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### Security logging names the user and the address
>
> Spring Security, which handles every login to the server, logs each attempt with the user name, the client's IP address and the session id. Failed logins for one user from many addresses, or for many users from one address, are what an attack looks like in this file. Because the file holds user names and addresses, treat it as personal data.
>
> **Why it matters:** "who tried to log in as admin last night?" now has an answer, from a file you can send to your security team or a log collector.

### 4. Switch It Off

1. Restore the copy, so the loggers and the appender go away:

```bash
X=/opt/pentaho/server/pentaho-server/tomcat/webapps/pentaho/WEB-INF/classes/log4j2.xml
sudo -u pentaho cp "$X.before-security-logging" "$X"
grep -c SECURITY "$X"
```

> **Success:** Checkpoint: `0`: no security logging is left in `log4j2.xml`, and within 40 seconds log4j2 stops writing `security.log`.

<div align="center">
<figure>
<img src="../_assets/images/adm-35-off.png" alt="Terminal: 0, no security logging left in log4j2.xml" width="800">
<figcaption>Security logging switched off</figcaption>
</figure>
</div>

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

### Solution <!-- no-step -->

Tabs 3 and 4 as a script: `on` adds the appender and the two loggers, `off` takes them out; no restart either way. Run it with `sudo bash ~/Downloads/security-logging.sh on` (or `off`).

[security-logging.sh](./files/solution/security-logging.sh)

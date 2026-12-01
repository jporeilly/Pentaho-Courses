# Mail Server

> **Warning:**
>
> #### Workshop - Mail Server
>
> Scheduled reports, bursting and the **Email** options all send through one mail server setting. Point the Pentaho Server at a test mail server on the lab machine, send the test message, and read exactly what arrived.
>
> **What you'll do**
>
> * Start `smtp-sink.py`, a test mail server that keeps every message as a file
> * Fill in **Administration > Mail Server** for SMTP without authentication
> * Send the test message and read it
> * Find the file the page writes, `email_config.xml`
>
> **Prerequisites:** [Authentication Method](../20-repository-authentication/guide.md), and `smtp-sink.py` from **Lab Files** below in your **Downloads** folder
>
> **Estimated time:** 10 minutes

<figure>

<figcaption class="pcm-video-caption">Walkthrough: coming soon</figcaption>

</figure>

---

> **Note:**
>
> #### A test mail server, not a real one
>
> `smtp-sink.py` listens on `127.0.0.1:2525`, accepts every message and delivers none: it writes each one to `~/mail-sink`. Nothing leaves the machine, so you can test freely. In production you enter your organization's relay, usually with **Basic** or **OAUTH 2.0** authentication and **Use Start TLS**.

:::: tabs

### 1. Start the Test Mail Server

1. In a new terminal, start the sink and leave it running:

```bash
python3 ~/Downloads/smtp-sink.py
```

> **Success:** Checkpoint: `smtp-sink listening on 127.0.0.1:2525; messages go to /home/<you>/mail-sink`.

<div align="center">
<figure>
<img src="../_assets/images/adm-21-sink.png" alt="Terminal: python3 ~/Downloads/smtp-sink.py printing smtp-sink listening on 127.0.0.1:2525; messages go to /home/pentaho/mail-sink" width="800">
<figcaption>The test mail server listening on port 2525</figcaption>
</figure>
</div>

### 2. Configure the Mail Server

1. In the User Console, open **Administration > Mail Server**.
2. Fill in **Send Mail Server Settings**:

| Field | Value |
| --- | --- |
| **Connection Protocol** | `SMTP` |
| **Host Name (SMTP)** | `localhost` |
| **Port** | `2525` |
| **Authentication Type** | `No Auth` |
| **Email "From" Address** | `pentaho@lab.local` |
| **Email "From" Name** | `Pentaho Server` |

Leave **Use Start TLS** and **Use SSL** clear. With **No Auth**, the user name, client and token fields disappear.

3. Select **Save**.

<div align="center">
<figure>
<img src="../_assets/images/adm-21-form.png" alt="Administration &gt; Mail Server: SMTP, host localhost, port 2525, No Auth, From pentaho@lab.local, From Name Pentaho Server" width="800">
<figcaption>The mail server settings for the test server</figcaption>
</figure>
</div>

### 3. Send the Test Message

1. Select **Test Email Configuration**.

> **Success:** Checkpoint: **Connection to the email server was successful. Check pentaho@lab.local to confirm.** Select **Close**. In the sink's terminal: `received a message from <pentaho@lab.local> to <pentaho@lab.local> -> /home/<you>/mail-sink/<time>.eml`.

2. Read the message:

```bash
cat "$(ls -1t ~/mail-sink/*.eml | head -1)"
```

> **Success:** Checkpoint: `From: Pentaho Server <pentaho@lab.local>`, `Subject: Diagnostic Verification Email` and the body `This is a test message to verify that email is configured properly.`

<div align="center">
<figure>
<img src="../_assets/images/adm-21-tested.png" alt="The Test Email Configuration dialog: Connection to the email server was successful" width="800">
<figcaption>The test message sent</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The test sends to the From address
>
> **Test Email Configuration** connects with the settings on the page and sends one message from the **From** address to the same address. That is why a test can succeed while scheduled mail to other people fails: the relay may accept mail for your own domain and refuse to relay to anyone else.
>
> **Why it matters:** after the test, schedule one report to a colleague's address before you tell users email works.

### 4. Find the Saved Settings

1. Print the main settings from the file the page wrote:

```bash
grep -o -E '<mail\.smtp\.(host|port|auth)>[^<]*|<mail\.from\.(default|name)>[^<]*' \
  /opt/pentaho/server/pentaho-server/pentaho-solutions/system/smtp-email/email_config.xml
```

> **Success:** Checkpoint: `<mail.smtp.host>localhost`, `<mail.smtp.port>2525`, `<mail.smtp.auth>false`, `<mail.from.default>pentaho@lab.local` and `<mail.from.name>Pentaho Server`.

<div align="center">
<figure>
<img src="../_assets/images/adm-21-config.png" alt="Terminal: mail.smtp.host localhost, port 2525, auth false, from pentaho@lab.local, name Pentaho Server" width="800">
<figcaption>What the page saved in email_config.xml</figcaption>
</figure>
</div>

> **Under the hood:**
>
> #### The properties go straight to the mail library
>
> The `<properties>` section of `email_config.xml` goes to the JavaMail API unchanged, as the file's own comment says. You can add any `mail.smtp.*` property it understands, such as `mail.smtp.connectiontimeout`, by hand. The same file has the `mail.userid` and `mail.password` the page saves for **Basic** authentication, so keep it readable by the `pentaho` user only.
>
> **Why it matters:** back up `pentaho-solutions/system/smtp-email` with the rest of the server's configuration; a rebuilt server without it sends nothing.

2. Stop the sink with `Ctrl+C` when you have finished, or leave it running for the capstone.

::::

## Lab Files

Click a file to download. It saves to your **Downloads** folder, where this lab's commands expect it.

The test mail server. Run it with `python3 ~/Downloads/smtp-sink.py`:

[smtp-sink.py](./files/smtp-sink.py)

### Solution <!-- no-step -->

The same settings through the REST API the Mail Server page calls: it saves them, reads them back and sends the test message. Start the sink first, then run it as yourself with `bash ~/Downloads/configure-mail.sh`.

[configure-mail.sh](./files/solution/configure-mail.sh)

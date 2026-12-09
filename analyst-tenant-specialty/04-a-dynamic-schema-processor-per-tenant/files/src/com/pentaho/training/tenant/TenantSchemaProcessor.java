package com.pentaho.training.tenant;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import mondrian.olap.Util;
import mondrian.spi.impl.FilterDynamicSchemaProcessor;

import org.pentaho.platform.api.engine.IPentahoSession;
import org.pentaho.platform.engine.core.system.PentahoSessionHolder;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * A Mondrian Dynamic Schema Processor that gives each tenant its own copy
 * of a shared schema.
 *
 * The schema carries the placeholder %TENANT% wherever a tenant code belongs,
 * for example in a table's SQL filter:
 *
 *   <Table name="ORDERFACT" schema="PUBLIC">
 *     <SQL dialect="generic">... "TERRITORY" = '%TENANT%' ...</SQL>
 *   </Table>
 *
 * The tenant code comes from, in this order:
 *   1. the session attribute "tenant", when a session startup action or
 *      single sign-on has set it;
 *   2. the user's one role named "Tenant <CODE>", for example
 *      "Tenant EMEA" gives EMEA.
 *
 * It fails closed: a user with no tenant, or with more than one tenant
 * role, gets the code NO_TENANT, which matches no rows.
 *
 * Configure it on the analysis data source with two parameters:
 *   DynamicSchemaProcessor = com.pentaho.training.tenant.TenantSchemaProcessor
 *   UseContentChecksum     = true
 */
public class TenantSchemaProcessor extends FilterDynamicSchemaProcessor {

  /** The placeholder the schema carries. */
  public static final String PLACEHOLDER = "%TENANT%";

  /** The session attribute that, when set, names the tenant. */
  public static final String SESSION_ATTRIBUTE = "tenant";

  /** Tenant roles are named with this prefix, then the tenant code. */
  public static final String ROLE_PREFIX = "Tenant ";

  /** What a user without exactly one tenant gets: a code no row has. */
  public static final String NO_TENANT = "NO_TENANT";

  @Override
  public String filter(String schemaUrl, Util.PropertyList connectInfo, InputStream stream)
      throws Exception {
    String schema = super.filter(schemaUrl, connectInfo, stream);
    return schema.replace(PLACEHOLDER, resolveTenant());
  }

  /** The tenant code for the user of the current request. */
  static String resolveTenant() {
    // 1. A tenant set on the session by a startup action or SSO.
    IPentahoSession session = PentahoSessionHolder.getSession();
    if (session != null) {
      Object fromSession = session.getAttribute(SESSION_ATTRIBUTE);
      if (fromSession != null) {
        return clean(fromSession.toString());
      }
    }

    // 2. The user's tenant role.
    List<String> tenants = new ArrayList<String>();
    Authentication auth = SecurityContextHolder.getContext().getAuthentication();
    if (auth != null) {
      for (GrantedAuthority authority : auth.getAuthorities()) {
        String role = authority.getAuthority();
        if (role != null && role.startsWith(ROLE_PREFIX)) {
          tenants.add(role.substring(ROLE_PREFIX.length()));
        }
      }
    }
    return tenants.size() == 1 ? clean(tenants.get(0)) : NO_TENANT;
  }

  /**
   * Keeps letters, digits and underscores only, upper-cased. The code goes
   * into SQL, so nothing a role name could carry may break out of the
   * quoted literal.
   */
  static String clean(String code) {
    String upper = code.trim().toUpperCase(Locale.ROOT);
    StringBuilder out = new StringBuilder();
    for (char c : upper.toCharArray()) {
      if ((c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == '_') {
        out.append(c);
      }
    }
    return out.length() == 0 ? NO_TENANT : out.toString();
  }
}

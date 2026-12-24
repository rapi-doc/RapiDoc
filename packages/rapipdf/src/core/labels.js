import { TRANSLATIONS } from "./translations.js";

/** The labels printed in the PDF, in English; the `labels` option replaces any of them. */
export const DEFAULT_LABELS = {
  index: "Contents",
  aboutApi: "About this API",
  api: "API",
  apiList: "API List",
  apiReference: "API Reference",
  apiVersion: "API Version",
  contact: "Contact and terms",
  name: "Name",
  email: "Email",
  url: "URL",
  termsOfService: "Terms of service",
  license: "License",
  servers: "Servers",
  securityAndAuthentication: "Security and Authentication",
  authorization: "AUTHORIZATION",
  noAuthorization: "none",
  or: "or",
  authorizationUrl: "Authorization URL",
  deviceAuthorizationUrl: "Device authorization URL",
  tokenUrl: "Token URL",
  refreshUrl: "Refresh URL",
  openIdConnectUrl: "OpenID Connect URL",
  scopes: "Scopes",
  key: "Key",
  type: "Type",
  example: "EXAMPLE",
  description: "Description",
  request: "REQUEST",
  requestBody: "BODY",
  response: "RESPONSE",
  responseHeaders: "Headers",
  responseModel: "BODY",
  required: "Required",
  deprecated: "Deprecated",
  allowed: "Allowed",
  default: "Default",
  readOnly: "Read only",
  writeOnly: "Write only",
  pattern: "Pattern",
  pathParameters: "Path parameters",
  queryParameters: "Query parameters",
  headerParameters: "Header parameters",
  cookieParameters: "Cookie parameters",
  noRequestParameters: "No request parameters",
  webhooks: "Webhooks",
  method: "Method",
  option: "OPTION",
  anyOf: "ANY OF",
  oneOf: "ONE OF",
  arrayOfObject: "Array of object",
};

/** The values of the `language` option. */
export const LANGUAGES = ["en", ...Object.keys(TRANSLATIONS)];

/**
 * The labels of a language, with `own` over them. A region is ignored: `pt-BR` is `pt`.
 * @param {string} [language] one of LANGUAGES; English without one
 * @param {Record<string, string>} [own]
 */
export function labelsFor(language, own = {}) {
  const code = (language || "en").toLowerCase().split(/[-_]/)[0];
  if (!LANGUAGES.includes(code)) {
    throw new Error(
      `No labels for the language "${language}": use ${LANGUAGES.join(", ")}, or your own with labels`,
    );
  }
  const labels = { ...DEFAULT_LABELS, ...TRANSLATIONS[code], ...own };
  // Before version 4 one label, `parameters`, followed the word path, query, header or cookie
  if (own.parameters) {
    for (const place of ["path", "query", "header", "cookie"]) {
      labels[`${place}Parameters`] = own[`${place}Parameters`] ?? `${place} ${own.parameters}`;
    }
  }
  return labels;
}

import type { INestApplication } from "@nestjs/common";
import type { ResponderOptions } from "@rapidoc/embed";

/** The options every RapiDoc integration takes, plus the ones specific to NestJS. */
export interface RapidocModuleOptions extends Omit<ResponderOptions, "nonce" | "uiPath" | "spec"> {
  /**
   * Content-Security-Policy nonce for the page's script and style elements, or a function that reads it
   * from the request. `req` and `res` are the adapter's own: Express's, or Fastify's request and reply.
   */
  nonce?: string | ((req: any, res: any) => string | undefined);
  /**
   * Put the page under the prefix of `app.setGlobalPrefix()`, as `SwaggerModule.setup` does with the same
   * option. Default `false`: the page is at `path` from the root of the app.
   */
  useGlobalPrefix?: boolean;
}

/** An OpenAPI document, such as the one `SwaggerModule.createDocument()` returns. */
export type OpenApiDocument = Record<string, unknown> | string;

export declare class RapidocModule {
  /**
   * Serves an API reference at `path` (`"docs"` → `/docs`), on the Express or Fastify adapter.
   * `document` is written into the page; a function is called on the first request. Pass `null` and
   * `options.specUrl` to have the browser fetch the document instead. Call it before `app.listen()`.
   */
  static setup(
    path: string,
    app: INestApplication,
    document?: OpenApiDocument | (() => OpenApiDocument) | null,
    options?: RapidocModuleOptions,
  ): void;
}

/** The version of rapidoc this package serves. */
export declare const rapidocVersion: string;

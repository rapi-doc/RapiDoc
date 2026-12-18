// node examples/server.js → http://localhost:4410/docs (add --fastify for the Fastify adapter)
// Plain JavaScript, so the decorators are applied by hand; in TypeScript they are @Controller and @Get.
import "reflect-metadata";
import { Controller, Get, Module, Query } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { ExpressAdapter } from "@nestjs/platform-express";
import { FastifyAdapter } from "@nestjs/platform-fastify";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { RapidocModule } from "../src/index.js";

class HelloController {
  hello(name) {
    return { message: `Hello, ${name ?? "world"}!` };
  }
}
Controller("hello")(HelloController);
Get()(
  HelloController.prototype,
  "hello",
  Object.getOwnPropertyDescriptor(HelloController.prototype, "hello"),
);
Query("name")(HelloController.prototype, "hello", 0);

class AppModule {}
Module({ controllers: [HelloController] })(AppModule);

const adapter = process.argv.includes("--fastify") ? new FastifyAdapter() : new ExpressAdapter();
const app = await NestFactory.create(AppModule, adapter);

const config = new DocumentBuilder().setTitle("NestJS example").setVersion("1.0.0").build();
const document = SwaggerModule.createDocument(app, config);
RapidocModule.setup("docs", app, document, {
  title: "NestJS example",
  options: { renderStyle: "focused" },
});

const port = Number(process.env.PORT ?? 4410);
await app.listen(port);
console.log(`RapiDoc at http://localhost:${port}/docs`);

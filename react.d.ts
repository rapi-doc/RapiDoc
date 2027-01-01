// Generated from the element sources by scripts/rapidoc-metadata.js. Do not edit.
import type { DetailedHTMLProps, HTMLAttributes } from "react";
import type {
  RapiDocAttributes,
  RapiDocElement,
  RapiDocMiniAttributes,
  RapiDocMiniElement,
} from "./rapidoc.js";
import type { RapiFlowAttributes, RapiFlowElement } from "./flow.js";

type ElementProps<E extends HTMLElement, A> = DetailedHTMLProps<HTMLAttributes<E>, E> &
  A & { class?: string };

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "rapi-doc": ElementProps<RapiDocElement, RapiDocAttributes>;
      "rapi-doc-mini": ElementProps<RapiDocMiniElement, RapiDocMiniAttributes>;
      "rapi-flow": ElementProps<RapiFlowElement, RapiFlowAttributes>;
    }
  }
}

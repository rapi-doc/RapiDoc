// Stands in for @forge/bridge in the tests; each page sets window.forge before the app loads.
export const view = {
  theme: { enable: async () => (document.documentElement.dataset.colorMode = window.forge.colorMode) },
  getContext: async () => ({
    moduleKey: window.forge.moduleKey ?? "rapidoc-operation",
    extension: { content: { id: "42" }, config: window.forge.config, modal: window.forge.modal },
  }),
  submit: async (payload) => void (window.forge.submitted = payload),
  close: async () => void (window.forge.closed = true),
};

export class Modal {
  constructor(options) {
    this.options = options;
  }
  async open() {
    const { onClose, ...options } = this.options;
    (window.forge.dialogs ??= []).push(options);
    window.forge.closeDialog = onClose;
  }
}

export const router = {
  open: async (url) => void (window.forge.opened ??= []).push(url),
};

// More attachments of a test's page: { "<file name>": "<content>" }
const files = () => window.forge.files ?? {};

export async function requestConfluence(url) {
  if (url.startsWith("/wiki/api/v2/pages/42/attachments")) {
    return Response.json({
      results: [
        { id: "att2", title: "photo.png" },
        ...Object.keys(files()).map((title, i) => ({ id: `file${i}`, title })),
        { id: "att1", title: "orders.yaml" },
      ],
    });
  }
  if (url === "/wiki/rest/api/content/42/child/attachment/att1/download") {
    return new Response(window.forge.spec);
  }
  const file = /attachment\/file(\d+)\/download$/.exec(url);
  if (file) return new Response(Object.values(files())[file[1]]);
  return new Response("", { status: 404 });
}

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

// As Confluence does: a page never published is found only when the request names that status
const hidesDraft = (url) => window.forge.isDraft && !url.includes("status=draft");

async function upload(url, body) {
  const file = body.get("file");
  (window.forge.uploads ??= []).push({ url, name: file.name, minorEdit: body.get("minorEdit") });
  const status = window.forge.uploadStatus?.shift();
  if (status || hidesDraft(url)) return new Response("", { status: status ?? 404 });
  if (file.name === "orders.yaml") {
    window.forge.spec = await file.text();
    return Response.json({ results: [{ id: "att1", title: file.name }] });
  }
  window.forge.files = { ...files(), [file.name]: await file.text() };
  const id = `file${Object.keys(files()).indexOf(file.name)}`;
  return Response.json({ results: [{ id, title: file.name }] });
}

// More attachments of a test's page: { "<file name>": "<content>" }
const files = () => window.forge.files ?? {};

export async function requestConfluence(url, init) {
  if (init?.method === "PUT") return upload(url, init.body);
  if (url.startsWith("/wiki/api/v2/pages/42/attachments")) {
    // A page with more attachments than one answer holds
    if (window.forge.isLongList && !url.includes("cursor=")) {
      const next = "/wiki/api/v2/pages/42/attachments?limit=250&cursor=2";
      return Response.json({ results: [{ id: "att3", title: "first.yaml" }], _links: { next } });
    }
    return Response.json({
      results: [
        { id: "att2", title: "photo.png" },
        ...Object.keys(files()).map((title, i) => ({ id: `file${i}`, title })),
        ...(window.forge.spec ? [{ id: "att1", title: "orders.yaml" }] : []),
      ],
    });
  }
  if (hidesDraft(url)) return new Response("", { status: 404 });
  if (url.startsWith("/wiki/rest/api/content/42/child/attachment/att1/download")) {
    return new Response(window.forge.spec);
  }
  const file = /attachment\/file(\d+)\/download/.exec(url);
  if (file) return new Response(Object.values(files())[file[1]]);
  return new Response("", { status: 404 });
}

// Markdown preview for the editor. marked, KaTeX and DOMPurify (~330 kB) are
// loaded the first time a preview is rendered, not when the editor opens.
type Render = (markdown: string) => Promise<string>;

let renderer: Promise<Render> | null = null;

const loadRenderer = async (): Promise<Render> => {
  const [{ Marked }, { default: markedKatex }, { default: DOMPurify }] =
    await Promise.all([
      import("marked"),
      import("marked-katex-extension"),
      import("dompurify"),
    ]);
  const marked = new Marked(
    markedKatex({ output: "mathml", throwOnError: false })
  );
  return async (markdown) => DOMPurify.sanitize(await marked.parse(markdown));
};

export const renderMarkdown = (markdown: string): Promise<string> => {
  if (!renderer) {
    renderer = loadRenderer().catch((e) => {
      // let the next preview retry, e.g. after a failed chunk download
      renderer = null;
      throw e;
    });
  }
  return renderer.then((render) => render(markdown));
};

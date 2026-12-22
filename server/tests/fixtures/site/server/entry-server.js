/** Stands in for the built site: reports what it was asked to render. */
let renders = 0;

export async function render({ url, fetchApi }) {
  renders += 1;
  const { status } = await fetchApi('/health');
  return {
    status: 200,
    lang: 'en',
    head: '<title>Fixture</title>',
    html: `<p id="url">${url}</p><p id="renders">${renders}</p><script>injected()</script>`,
    state: { api: status, text: '</script>' },
    module: 'src/pages/Home.jsx',
  };
}

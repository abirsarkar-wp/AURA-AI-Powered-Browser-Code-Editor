export const metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <article className="max-w-2xl mx-auto px-6 py-16 space-y-4 [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:pt-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1 [&_a]:underline">
      <h1>Terms of Service</h1>
      <p>AURA is a free portfolio project provided as is, without any warranty or uptime guarantee.</p>
      <ul>
        <li>Do not use AURA to store secrets, run malicious code, or abuse the AI assistant. AI use is rate limited.</li>
        <li>You keep ownership of the code you write or import. Only import repositories you have the right to use.</li>
        <li>Projects may be removed at any time, so keep your own copy of anything important.</li>
      </ul>
      <p>Questions: open an issue on the{" "}
        <a href="https://github.com/abirsarkar-wp/AURA-AI-Powered-Browser-Code-Editor">project&apos;s GitHub repository</a>.</p>
    </article>
  );
}

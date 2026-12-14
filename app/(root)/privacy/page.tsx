export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <article className="max-w-2xl mx-auto px-6 py-16 space-y-4 [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:pt-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1 [&_a]:underline">
      <h1>Privacy Policy</h1>
      <p>AURA is a personal portfolio project. This page explains what it stores when you use it.</p>
      <h2>What we collect</h2>
      <ul>
        <li>When you sign in with GitHub or Google: your name, email address and profile picture, and the sign-in tokens the provider returns.</li>
        <li>The projects you create or import, including their files.</li>
        <li>Messages and code you send to the AI assistant are forwarded to the AI provider (Groq) to generate a reply. They are not stored by AURA.</li>
      </ul>
      <h2>How it is used</h2>
      <p>Only to sign you in and to save and run your projects. Nothing is sold, shared for advertising, or used to train models by AURA.</p>
      <h2>Where it is stored</h2>
      <p>Data is stored in a Neon Postgres database and served through Cloudflare. Code you run executes in your own browser.</p>
      <h2>Deleting your data</h2>
      <p>You can delete any project from the dashboard. To delete your account and all its data, open an issue on the{" "}
        <a href="https://github.com/abirsarkar-wp/AURA-AI-Powered-Browser-Code-Editor">project&apos;s GitHub repository</a>.</p>
    </article>
  );
}

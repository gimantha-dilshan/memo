import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { CONTACT } from "../_legal/LegalPage";

export const metadata: Metadata = {
  title: "Terms of service - Memo",
  alternates: { canonical: "/tos" },
  description: "The rules for using Memo, and what you can expect from it.",
};

const link = "text-accent underline underline-offset-4";

export default function TermsPage() {
  return (
    <LegalPage title="Terms of service" updated="26 December 2026">
      <h2>Agreeing to these terms</h2>
      <p>
        These terms are between you and SpineGrid, which runs Memo. By using Memo you agree to them.
        If you do not agree, please do not use Memo.
      </p>

      <h2>What Memo does</h2>
      <p>
        Memo is a gallery for photos and videos kept in your own Google Drive. It lets you upload,
        view, organise, download and delete files that you added through Memo.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>You need a Google account, and must be old enough to hold one where you live.</li>
        <li>Keep your Google account secure. You are responsible for what happens in Memo through it.</li>
        <li>Memo needs your permission to manage its own files in your Drive. You can withdraw it at any time.</li>
      </ul>

      <h2>Your photos and videos</h2>
      <p>
        Your files stay yours. We claim no ownership of them. You allow Memo to handle them only as
        needed to do what you ask, such as uploading a file or showing it to you. The{" "}
        <Link className={link} href="/privacy">privacy policy</Link> explains what Memo can access.
      </p>

      <h2>Fair use</h2>
      <p>When you use Memo, you must not:</p>
      <ul>
        <li>store or handle content that is illegal, or that you have no right to use;</li>
        <li>harm, overload or break into Memo, or get around its security;</li>
        <li>access another person&apos;s account or files without permission.</li>
      </ul>

      <h2>Storage and other services</h2>
      <p>
        Your files use the storage in your Google account, and Google&apos;s limits and any Google
        charges apply. Memo also relies on Clerk for sign-in and Vercel for hosting. Your use of
        Google Drive is covered by Google&apos;s own terms. We do not control these services.
      </p>

      <h2>Deleting files</h2>
      <p>
        Deleting a file in Memo moves it to your Google Drive trash. Google removes it for good
        after 30 days. If you choose Delete forever on the Trash page, it is removed at once. We cannot
        bring back a file that was removed for good. Memo is not a backup, so keep another copy of
        anything you cannot afford to lose.
      </p>

      <h2>Changes to Memo</h2>
      <p>
        We may change, pause or stop Memo. If that happens, your files remain in your Google Drive.
      </p>

      <h2>Ending your use</h2>
      <p>
        You can stop at any time by removing Memo from{" "}
        <a className={link} href="https://myaccount.google.com/connections">your Google account connections</a>.
        We may suspend access for anyone who breaks these terms or puts Memo or other people at risk.
      </p>

      <h2>No warranty</h2>
      <p>
        Memo is provided as it is and as available. We do not promise that it will always work, be
        free of errors, or suit a particular purpose.
      </p>

      <h2>Limits on our responsibility</h2>
      <p>
        As far as the law allows, SpineGrid is not responsible for lost files, lost data or indirect
        losses that come from using Memo, or from not being able to use it. Nothing in these terms
        removes rights that the law gives you and that cannot be limited.
      </p>

      <h2>Changes to these terms</h2>
      <p>
        We may update these terms. The date at the top shows the latest version. If you keep using
        Memo after a change, the new terms apply.
      </p>

      <h2>Contact</h2>
      <p>Questions? Email <a className={link} href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
    </LegalPage>
  );
}

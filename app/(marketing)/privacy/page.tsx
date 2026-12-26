import type { Metadata } from "next";
import LegalPage, { CONTACT } from "../_legal/LegalPage";

export const metadata: Metadata = {
  title: "Privacy policy - Memo",
  alternates: { canonical: "/privacy" },
  description: "What Memo can access, where your files live, and how to remove access.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="26 December 2026">
      <h2>What Memo can access</h2>
      <p>
        You sign in with Google. Memo receives your name, email address and profile picture, and
        asks for one Google Drive permission: <code>drive.file</code>. With it, Memo can only see
        and change files and folders that Memo itself created. It cannot read the rest of your Drive.
      </p>

      <h2>Where your files live</h2>
      <p>
        Photos and videos are stored in your own Google Drive, in a folder called My Gallery. They
        travel directly between your browser and Google. They do not pass through Memo&apos;s servers,
        and Memo keeps no copy.
      </p>

      <h2>What Memo processes</h2>
      <ul>
        <li>
          File details such as name, size, date, dimensions, album, album cover and favourite mark, read from
          Drive to show your gallery. Memo has no database of its own.
        </li>
        <li>How much Google storage you have and use, read from Google to show it in Settings.</li>
        <li>
          A short-lived Google access token, used by our server and your browser to talk to Google
          Drive. Memo does not store it on its servers.
        </li>
        <li>Account and session data, handled by Clerk, our sign-in provider.</li>
        <li>Standard request logs, handled by Vercel, our hosting provider.</li>
      </ul>

      <h2>What Memo does not do</h2>
      <p>No ads, no tracking scripts, no selling or sharing of your data, and no training of AI models with it.</p>

      <h2>Google API Services</h2>
      <p>
        Memo&apos;s use and transfer of information received from Google APIs follows the{" "}
        <a className="text-accent underline underline-offset-4" href="https://developers.google.com/terms/api-services-user-data-policy">
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements.
      </p>

      <h2>Deleting your data</h2>
      <ul>
        <li>Deleting in Memo moves a file to your Google Drive trash. Google removes it after 30 days, or at once if you choose Delete forever on Memo&apos;s Trash page.</li>
        <li>
          To remove Memo&apos;s access, open{" "}
          <a className="text-accent underline underline-offset-4" href="https://myaccount.google.com/connections">
            your Google account connections
          </a>
          . Your files stay in your Drive.
        </li>
        <li>To delete your Memo account, email us.</li>
      </ul>

      <h2>Contact</h2>
      <p>
        <a className="text-accent underline underline-offset-4" href={`mailto:${CONTACT}`}>{CONTACT}</a>
      </p>
    </LegalPage>
  );
}

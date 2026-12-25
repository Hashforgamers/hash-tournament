import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "Terms for hosts and colleges", robots: { index: true, follow: true } };

/** The version that `TERMS` in hfg-dashboard stores with each acceptance. Change both together. */
const VERSION = "25 December 2026";

const HOST: [string, string[]][] = [
  ["What Hash does", [
    "Hashforgamers Pvt Ltd (\"Hash\") provides software: tournament pages, entries, passes, brackets, results and messages. Hash is an intermediary. It does not organize, sponsor, referee or co-host your tournament, and it is not a party to any agreement between you, players, sponsors or venues.",
    "You are the organizer. You decide the rules, run the matches and are responsible to everyone who takes part.",
  ]],
  ["Who can host", [
    "You must be at least 18 and allowed to act for the organization that you name. Hash checks your documents before you can create a tournament.",
    "Verification means that Hash looked at the documents you sent. It is not a guarantee of your tournament, and you may not present it as one.",
    "Give true details and tell Hash when they change. One organization has one account.",
  ]],
  ["No online money games", [
    "You may not offer a game where players pay or stake something in the hope of winning money or anything of value. This includes betting, wagers, prediction contests and prize pools made from entry fees.",
    "Entry is free. Only a verified college that accepted the college terms can charge for entry, and a tournament with an entry fee cannot have a prize. The one exception is a game that holds a valid e-sport registration under the Promotion and Regulation of Online Gaming Act, 2025, after Hash has recorded the certificate.",
    "You may not collect entry money in any other way, such as a payment link in the description, the rules or a message.",
  ]],
  ["Money", [
    "Hash never collects, holds or passes on entry fees, sponsor money or prizes. You receive and pay them yourself, and you are responsible for receipts, refunds and all taxes, including GST and tax deducted on prizes.",
    "You pay Hash a verification fee once and a fixed platform fee for each tournament. You see each amount before you pay. The platform fee does not depend on entry fees, sponsors or prizes.",
    "The verification fee pays for the check and is not returned if Hash cannot verify you. Hash returns a platform fee when the tournament could not be published because of a fault at Hash.",
  ]],
  ["Prizes", [
    "Pay every prize that you announce, in full, within 7 days after you publish the results. You cannot lower or withdraw a prize after play has started.",
    "You cannot publish another tournament while a prize is overdue. Hash can show on your public page which prizes were confirmed by the winners.",
  ]],
  ["Fair play and disputes", [
    "Publish clear rules before entries open and apply them equally. Follow the tournament rules and licences of the game's publisher. You get the permissions you need yourself.",
    "Answer every dispute that a team opens. Your decision about the match stands. A team can complain to Hash about how you behaved. Hash can then warn you, hide a tournament or suspend your account, but it does not change results.",
  ]],
  ["Sponsors and content", [
    "Betting, gambling, fantasy money games, tobacco, alcohol, adult content and illegal products cannot sponsor a tournament or appear in it.",
    "Only use names, logos, pictures and streams that you have the right to use. Never post unlawful, hateful or misleading content.",
  ]],
  ["Players and their data", [
    "Use the details of players only to run the tournament in which they entered. Do not sell or share them or use them for advertising. Keep them safe and delete your copies when you no longer need them. You are responsible for your use of this data under the Digital Personal Data Protection Act, 2023.",
    "Get the permission of a parent or guardian before anyone under 18 takes part, and follow the age rating of the game.",
    "Keep venues safe. You are responsible for permissions, security, first aid and insurance.",
  ]],
  ["Your documents", [
    "Hash uses your PAN and ID only to check who you are. Aadhaar is never required. Hash deletes the files after the check and keeps the document number in encrypted form for as long as the law needs it.",
  ]],
  ["Suspension and responsibility", [
    "Hash can refuse, hide or remove a tournament and suspend an account that breaks these terms or the law, or when an authority asks for it. You remain responsible for prizes and refunds that you owe.",
    "You cover the losses, claims and legal costs of Hash that come from your tournament, your content or your breach of these terms.",
    "Hash provides the software as it is and does not promise that it always works without interruption. As far as the law allows, Hash is not liable for indirect losses, and its total liability to you is limited to the fees you paid to Hash for the tournament concerned. Nothing here limits liability that the law does not allow to limit.",
  ]],
  ["Changes, contact and law", [
    "Hash can change these terms. You are told before a change applies and can stop hosting if you do not agree.",
    "Send questions, complaints and legal notices to support@hashforgamers.co.in. The registered office is on the support page of hashforgamers.com.",
    "Indian law applies. The courts of Mumbai, Maharashtra have exclusive jurisdiction.",
  ]],
];
const COLLEGE: [string, string[]][] = [
  ["Who accepts these terms", [
    "A faculty member or officer who may act for the college accepts them from an official college email address. The host terms above also apply to the college.",
    "You confirm that the college knows about its tournaments, allows the named team to run them in its name, and can withdraw this at any time by writing to support@hashforgamers.co.in.",
  ]],
  ["Entry fees go to the college", [
    "The college can charge for entry to cover its costs. Players pay straight to the account that the college gives here. It must belong to the college and not to a student or another person.",
    "Hash checks the account, shows it to teams that entered, and never receives, holds or returns the money. Hash is not a payment service, agent or collector for the college.",
    "The college issues receipts, returns fees when a tournament is canceled or a team is refused after it paid, and handles all taxes and its own approvals.",
    "A tournament with an entry fee has no prize money and no prize of value, unless the game is registered as an e-sport and Hash has recorded the certificate.",
  ]],
  ["Changing the account", [
    "Only the college can change the account, by writing to Hash from the official email address. Tell Hash at once if the account is wrong or misused.",
  ]],
  ["Students", [
    "The college is responsible for supervision, safety and discipline at its venue, and for the permission of parents where a student is under 18.",
  ]],
];

function Part({ id, title, rows }: { id: string; title: string; rows: [string, string[]][] }) {
  return (
    <section id={id} className="scroll-mt-6">
      <h2 className="narrow text-3xl font-bold">{title}</h2>
      <ol className="mt-5 space-y-6">
        {rows.map(([heading, texts], i) => (
          <li key={heading} className="grid grid-cols-[34px_minmax(0,1fr)]"><span className="text-lg font-bold text-primary">{i + 1}</span><div><h3 className="text-lg font-bold">{heading}</h3>{texts.map((text) => <p key={text} className="mt-2 leading-relaxed">{text}</p>)}</div></li>
        ))}
      </ol>
    </section>
  );
}

export default function Terms() {
  return (
    <div>
      <header className="no-print bg-rail px-4 py-3 text-white"><Link href="/login" className="mx-auto flex max-w-3xl items-center gap-2.5"><Image src="/hash_for_gamer_logo.png" alt="" width={34} height={34} className="rounded-md" /><span className="narrow text-lg font-bold">Hash Tournaments</span></Link></header>
      <main className="mx-auto max-w-3xl space-y-12 px-4 py-8 pb-20">
        <div>
          <h1 className="narrow text-4xl font-extrabold">Terms for tournament hosts</h1>
          <p className="mt-2 text-muted-foreground">Version of {VERSION}. In short: Hash provides the software. The host runs the tournament, and handles all money with players, winners and sponsors.</p>
          <nav aria-label="On this page" className="no-print mt-4 flex gap-5 font-semibold text-primary"><a href="#host" className="hover:underline">All hosts</a><a href="#college" className="hover:underline">Colleges</a></nav>
        </div>
        <Part id="host" title="Terms for all hosts" rows={HOST} />
        <Part id="college" title="Extra terms for colleges" rows={COLLEGE} />
      </main>
    </div>
  );
}

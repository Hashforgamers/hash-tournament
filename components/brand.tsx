import Image from "next/image";

/** The Hash logo and the name of the app, set like the header of hashforgamers.com. */
export function Brand() {
  return (
    <span className="flex shrink-0 items-center gap-2 text-white">
      <Image src="/hash-logo.png" alt="" width={44} height={44} priority className="h-9 w-9 sm:h-11 sm:w-11" />
      <span className="font-display whitespace-nowrap text-xl sm:text-2xl">Hash <span className="brand-text">Tournaments</span></span>
    </span>
  );
}

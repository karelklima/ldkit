import { MagnifyingGlassIcon } from "@heroicons/react/16/solid";
import Link from "next/link";

export function Header() {
  return (
    <header className="bg-black">
      <div className="max-w-6xl mx-auto py-6 px-4 sm:px-6 lg:px-8 flex flex-row justify-between">
        <h1 className="text-3xl font-black leading-tight bg-yellow-500 px-2.5 pt-0.5 rounded-sm">
          <Link href="/">LDMDb</Link>
        </h1>
        <form action="/search" method="GET" className="flex items-center">
          <input
            type="text"
            name="query"
            placeholder="Search for Movies or Actors"
            className="border border-gray-300 bg-white text-black placeholder:text-gray-400 px-4 py-2 w-72 rounded-l focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="border border-yellow-500 bg-yellow-500 hover:bg-blue-600 font-semibold p-2 rounded-r cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <MagnifyingGlassIcon width={24} />
          </button>
        </form>
        <ul className="flex-0-1-auto flex items-center overflow-x-auto text-white">
          <a className="px-4" href="https://ldkit.io">
            Built with LDkit
          </a>
          <a className="px-4" href="https://github.com/karelklima/ldkit">
            <IconGitHub />
          </a>
        </ul>
      </div>
    </header>
  );
}

export function IconGitHub() {
  return (
    <svg
      className="h-8 w-8"
      fill="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill-rule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
        clip-rule="evenodd"
      ></path>
    </svg>
  );
}

const paths = {
  bag: "M5 8h14l1 13H4L5 8Z M9 9V6a3 3 0 0 1 6 0v3",
  search: "M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z m-2 6 5 5",
  home: "m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 21v-7h6v7",
  account: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z M9 9a3 3 0 1 1 4.87 2.35C12.6 12.3 12 13 12 14 M12 17h.01",
};

export default function StoreIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg className="store-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

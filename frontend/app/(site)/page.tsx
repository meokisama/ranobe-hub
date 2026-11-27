import { Epilogue } from "@/components/home/epilogue";
import { HomeShelf } from "@/components/home/home-shelf";
import { KonoranoShelf } from "@/components/home/konorano-shelf";
import { fetchList } from "@/lib/server-fetch";
import type { Metadata } from "next";
import type { Ebook, Konorano } from "@/lib/types";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [ebooks, konoranos] = await Promise.all([
    fetchList<Ebook>("/ebooks", "ebooks", "ebooks"),
    fetchList<Konorano>("/konoranos", "konoranos", "konoranos"),
  ]);

  return (
    <>
      <HomeShelf ebooks={ebooks} />
      <KonoranoShelf items={konoranos} />
      <Epilogue />
    </>
  );
}

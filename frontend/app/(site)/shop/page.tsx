import CataloguePage from "../../../components/store/CataloguePage";

export const metadata = { title: "Shop | Exomaerc", description: "Browse products, categories and brands at Exomaerc." };

export default async function Shop({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <CataloguePage filters={await searchParams} />;
}

import CataloguePage, { collectionMetadata } from "../../../../components/store/CataloguePage";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props) {
  return collectionMetadata({ kind: "category", slug: (await params).slug });
}

export default async function CollectionPage({ params, searchParams }: Props) {
  return <CataloguePage filters={await searchParams} scope={{ kind: "category", slug: (await params).slug }} />;
}

// SPIKE (#query-url): query-string OG image, for measurement only. Do not merge.
import PairImage from "../../vs/[pair]/opengraph-image";

export async function GET(request: Request) {
  const j = new URL(request.url).searchParams.get("j") ?? "";
  return PairImage({
    params: Promise.resolve({ pair: j.split(",").join("-vs-") }),
  });
}

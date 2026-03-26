import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

type SupportedMediaType = "image/jpeg" | "image/png" | "image/gif" | "image/webp";

const SUPPORTED_TYPES: SupportedMediaType[] = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
];

export async function POST(request: Request) {
  try {
    const { image } = await request.json();

    if (!image || typeof image !== "string") {
      return Response.json({ error: "画像データが不正です" }, { status: 400 });
    }

    const mediaTypeMatch = image.match(/^data:(image\/[a-z]+);base64,/);
    const rawMediaType = mediaTypeMatch?.[1] ?? "image/jpeg";
    const mediaType: SupportedMediaType = SUPPORTED_TYPES.includes(
      rawMediaType as SupportedMediaType
    )
      ? (rawMediaType as SupportedMediaType)
      : "image/jpeg";

    const base64Data = image.replace(/^data:image\/[a-z]+;base64,/, "");

    const response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 400,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: mediaType, data: base64Data },
            },
            {
              type: "text",
              text: "この画像に写っている食材をすべて日本語でリストアップしてください。「食材名（大まかな量）」の形式で1行1食材で答えてください。食材以外のものは無視し、余計な説明は不要です。",
            },
          ],
        },
      ],
    });

    const text =
      response.content[0].type === "text" ? response.content[0].text : "";
    return Response.json({ ingredients: text });
  } catch (error) {
    console.error("image-analyze error:", error);
    return Response.json({ error: "画像の解析に失敗しました" }, { status: 500 });
  }
}

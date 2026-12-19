// app/actions/addComment.ts
"use server";

import { client } from "@/sanity/lib/client";
import { revalidateTag } from "next/cache";


export async function addCommentAction(novelId: string, name: string, commentText: string) {
  const links = (commentText.match(/https?:\/\/|www\./gi) || []).length;
  if (links > 0 || commentText.trim().length < 2 || commentText.length > 2000 || name.trim().length < 2 || name.length > 80) {
    throw new Error("Comment rejected by spam guard");
  }

  const newComment = await client.create({
    _type: "comment",
    name,
    comment: commentText,
    approved: true,
    _createdAt: new Date().toISOString(),
  });

  await client
    .patch(novelId)
    .setIfMissing({ comment: [] })
    .append("comment", [{ _type: "reference", _ref: newComment._id }])
    .commit();

  revalidateTag("episodes", "max");
  revalidateTag("novels", "max");

  return newComment;
}

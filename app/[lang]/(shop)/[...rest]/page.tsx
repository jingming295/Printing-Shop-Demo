import { notFound } from "next/navigation";

// 没有这一页的地址都落到这里，才会用上这个语言的 not-found
export default function UnknownPage()
{
    notFound();
}

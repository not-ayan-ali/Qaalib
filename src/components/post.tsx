import { Heart, MessageCircle } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { colors, useNow } from "@/components/ui";
import { age } from "@/lib/days";
import { type Post, ummah } from "@/lib/ummah";

/** Initials in a round chip; "You" chips are highlighted, as in the Post design. */
export function Avatar({ name, size, mine }: { name: string; size: 24 | 32; mine?: boolean }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
  return (
    <View
      className={`items-center justify-center rounded-full ${
        mine ? "bg-surface-container-highest" : "bg-surface-container-high"
      } ${size === 24 ? "h-6 w-6" : "h-8 w-8"}`}
    >
      <Text
        className={`font-label ${mine ? "text-primary-container" : "text-on-surface-variant"} ${
          size === 24 ? "text-[10px] leading-3" : "text-label-caps"
        }`}
      >
        {initials}
      </Text>
    </View>
  );
}

/** "2h", "Just now": the age label next to an author. */
export function useAge() {
  const { t } = useTranslation();
  const now = useNow().getTime();
  return (createdAt: number) => {
    const a = age(createdAt, now);
    return t(a.key, { count: a.count });
  };
}

/** Author line, text, and like and comment counts. Used by the feed and the Post screen. */
export function PostBody({ post, onComments }: { post: Post; onComments?: () => void }) {
  const { t } = useTranslation();
  const ago = useAge();
  const name = post.authorName || t("menu.guest");
  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-3">
        <Avatar name={name} size={32} />
        <Text className="font-label text-on-surface shrink text-[15px] leading-5">{name}</Text>
        <Text className="font-body text-body-md text-on-surface-variant">
          {ago(post.createdAt)}
        </Text>
      </View>
      <Text className="font-body text-body-lg text-on-surface">{post.text}</Text>
      <View className="flex-row items-center gap-5 pt-1">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("ummah.like", { count: post.likes })}
          accessibilityState={{ selected: post.liked }}
          hitSlop={8}
          onPress={() => ummah.toggleLike(post.id)}
          className="min-h-8 flex-row items-center gap-1.5"
        >
          <Heart
            size={16}
            strokeWidth={1.5}
            color={post.liked ? colors.primaryContainer : colors.onSurfaceVariant}
            fill={post.liked ? colors.primaryContainer : "none"}
          />
          <Text
            className={`font-body text-body-md ${post.liked ? "text-primary-container" : "text-on-surface-variant"}`}
          >
            {post.likes}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("ummah.commentCount", { count: post.comments })}
          disabled={!onComments}
          hitSlop={8}
          onPress={onComments}
          className="min-h-8 flex-row items-center gap-1.5"
        >
          <MessageCircle size={16} strokeWidth={1.5} color={colors.onSurfaceVariant} />
          <Text className="font-body text-body-md text-on-surface-variant">{post.comments}</Text>
        </Pressable>
      </View>
    </View>
  );
}

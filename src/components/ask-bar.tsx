import { Send } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, TextInput, View } from "react-native";

import { colors } from "@/components/ui";

/** The question input with its send button, under Ask and a conversation. */
export function AskBar(props: {
  value: string;
  onChange: (text: string) => void;
  onSend: (question: string) => void;
  disabled?: boolean;
  bottom: number;
}) {
  const { t } = useTranslation();
  const question = props.value.trim();
  const send = () => {
    if (!question || props.disabled) return;
    props.onSend(question);
    props.onChange("");
  };
  return (
    <View className="px-4" style={{ paddingBottom: props.bottom }}>
      <View className="bg-surface-container-low border-outline-variant flex-row items-center gap-2 rounded border py-1 pr-1 pl-4">
        <TextInput
          value={props.value}
          onChangeText={props.onChange}
          onSubmitEditing={send}
          maxLength={500}
          returnKeyType="send"
          placeholder={t("ask.placeholder")}
          placeholderTextColor={colors.onSurfaceVariant}
          accessibilityLabel={t("ask.placeholder")}
          cursorColor={colors.primaryContainer}
          selectionColor={colors.primaryContainer}
          className="font-body text-body-md text-on-surface min-h-11 flex-1 py-2"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("ask.send")}
          disabled={!question || props.disabled}
          onPress={send}
          className={`h-11 w-11 items-center justify-center rounded ${question && !props.disabled ? "" : "opacity-40"}`}
        >
          <Send size={20} strokeWidth={1.5} color={colors.primaryContainer} />
        </Pressable>
      </View>
    </View>
  );
}

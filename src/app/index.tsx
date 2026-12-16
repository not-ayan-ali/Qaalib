import { BookOpen } from "lucide-react-native";
import { Text, View } from "react-native";

// Placeholder until the real screens land: shows tokens, fonts and an icon render.
export default function Home() {
  return (
    <View className="gap-gutter bg-background p-container-padding flex-1 items-center justify-center">
      <BookOpen color="#f2be8c" size={32} strokeWidth={1.5} />
      <Text className="font-display text-display-lg-mobile text-on-surface">Qaalib</Text>
      <Text className="font-body text-body-md text-on-surface-variant">Scholarly Tactile</Text>
      <Text className="font-note text-note-sm text-primary">bismillah</Text>
      <Text className="font-arabic text-body-lg text-on-surface">بسم الله</Text>
    </View>
  );
}

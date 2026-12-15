import { Children, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type TextProps, type ViewProps } from "react-native";
import type { Usage } from "@/lib/api-types";
import type { ApiError } from "@/lib/api";
import { num } from "@/lib/format";
import { MONO, useColors, type Colors } from "@/lib/theme";

type Variant = "body" | "title" | "strong" | "label" | "mono";

export function Txt({ variant = "body", tone = "fg", style, ...props }: TextProps & { variant?: Variant; tone?: keyof Colors }) {
  const c = useColors();
  return <Text {...props} style={[text[variant], { color: c[tone] }, style]} />;
}

export function Card({ style, ...props }: ViewProps) {
  const c = useColors();
  return <View {...props} style={[styles.card, { backgroundColor: c.soft, borderColor: c.line }, style]} />;
}

export function Button({ title, onPress, disabled, secondary }: { title: string; onPress: () => void; disabled?: boolean; secondary?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.control,
        styles.button,
        { borderColor: secondary ? c.line : c.brand, backgroundColor: secondary ? c.bg : c.brand, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
      ]}
    >
      <Txt variant="strong" tone={secondary ? "fg" : "onBrand"}>
        {title}
      </Txt>
    </Pressable>
  );
}

export function Field({ label, style, ...props }: TextInputProps & { label?: string }) {
  const c = useColors();
  return (
    <View>
      {label ? (
        <Txt variant="label" tone="muted" style={styles.fieldLabel}>
          {label}
        </Txt>
      ) : null}
      <TextInput
        accessibilityLabel={label ?? props.placeholder}
        autoCorrect={false}
        placeholderTextColor={c.muted}
        {...props}
        style={[styles.control, styles.input, { borderColor: c.line, backgroundColor: c.bg, color: c.fg }, style]}
      />
    </View>
  );
}

/**
 * Arama alanı. Her tuşta değil, klavyede "ara"ya basılınca ya da alandan çıkılınca `onSearch` çağrılır:
 * her yeni sorgu token harcadığı için yazarken istek atılmaz.
 */
export function SearchField({ label, placeholder, onSearch }: { label: string; placeholder: string; onSearch: (value: string) => void }) {
  const [value, setValue] = useState("");
  const submit = () => onSearch(value.trim());
  return <Field label={label} placeholder={placeholder} returnKeyType="search" value={value} onChangeText={setValue} onSubmitEditing={submit} onBlur={submit} />;
}

/** Çocukları eşit genişlikte yan yana dizer. */
export function Row({ children }: { children: ReactNode }) {
  return (
    <View style={styles.row}>
      {Children.map(children, (child) => (child ? <View style={styles.fill}>{child}</View> : null))}
    </View>
  );
}

/** Yan yana seçenekler (ör. Türkiye / Avrupa). */
export function Segmented<T extends string>({ options, value, onChange }: { options: Array<{ value: T; label: string }>; value: T; onChange: (value: T) => void }) {
  const c = useColors();
  return (
    <View style={[styles.segmented, { borderColor: c.line }]}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(o.value)}
            style={[styles.segment, { backgroundColor: selected ? c.brand : c.bg }]}
          >
            <Txt variant="strong" tone={selected ? "onBrand" : "muted"}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Renkli nokta + metin. Anlamı yalnızca renk değil, metin de taşır. */
export function Badge({ label, tone }: { label: string; tone: "ok" | "busy" | "bad" | "muted" }) {
  const c = useColors();
  return (
    <View style={styles.badge}>
      <View style={[styles.dot, { backgroundColor: c[tone] }]} />
      <Txt variant="label">{label}</Txt>
    </View>
  );
}

export function Section({ title, endpoint, children }: { title: string; endpoint?: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <View>
        <Txt variant="strong" accessibilityRole="header">
          {title}
        </Txt>
        {endpoint ? (
          <Txt variant="mono" tone="muted">
            {endpoint}
          </Txt>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export const Loading = () => <ActivityIndicator style={styles.loading} accessibilityLabel="Yükleniyor" />;

const HINT: Record<string, string> = {
  MISSING_API_KEY: ".env.local dosyasına SARJAG_API_KEY ekleyin ve `npm start` komutunu yeniden çalıştırın.",
  INVALID_API_KEY: "Anahtar hatalı, iptal edilmiş ya da süresi dolmuş. ŞarjApi panelinden yeni anahtar oluşturun.",
  INSUFFICIENT_TOKENS: "Token bakiyesi yetersiz. ŞarjApi panelinden token yükleyin.",
  TRIAL_EXPIRED: "Deneme süresi doldu. Projeye paket alın.",
  RATE_LIMITED: "Dakikalık istek limiti aşıldı; biraz bekleyip tekrar deneyin.",
  MINER_TIMEOUT: "Veri kaynağı yanıt vermedi; harcanan token iade edildi. Birazdan tekrar deneyin.",
  MINER_UNREACHABLE: "Veri kaynağına ulaşılamadı; harcanan token iade edildi.",
  MINER_ERROR: "Veri kaynağı hata döndü; harcanan token iade edildi.",
  NETWORK_ERROR: "İnternet bağlantınızı ve geliştirme sunucusunun (npm start) çalıştığını kontrol edin.",
};

/** API hatasını okunur gösterir; sık görülen kodlar için ne yapılacağını da yazar. */
export function ErrorBox({ error, onRetry }: { error: ApiError; onRetry?: () => void }) {
  const c = useColors();
  return (
    <View style={[styles.card, { borderColor: c.bad }]} accessibilityRole="alert">
      <Txt variant="mono" tone="bad">
        {error.status ? `${error.status} · ${error.code}` : error.code}
      </Txt>
      <Txt>{error.message}</Txt>
      {HINT[error.code] ? <Txt tone="muted">{HINT[error.code]}</Txt> : null}
      {error.retryAfter ? <Txt tone="muted">{error.retryAfter} sn sonra tekrar deneyin.</Txt> : null}
      {onRetry ? <Button secondary title="Tekrar dene" onPress={onRetry} /> : null}
    </View>
  );
}

/** İsteğin harcadığı token. Geliştirici örneği olduğu için gösteriyoruz; kendi uygulamanızda kullanıcıya göstermeyin. */
export function UsageNote({ usage }: { usage: Usage }) {
  return (
    <Txt variant="mono" tone="muted">
      {usage.cached ? "Önbellekten geldi, token harcanmadı" : `Harcanan: ${usage.cost ?? "—"} token · kalan: ${usage.balance != null ? num(usage.balance) : "—"}`}
    </Txt>
  );
}

const text = StyleSheet.create({
  body: { fontSize: 14, lineHeight: 20 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: "600", letterSpacing: -0.4 },
  strong: { fontSize: 15, lineHeight: 20, fontWeight: "600" },
  label: { fontSize: 13, lineHeight: 18 },
  mono: { fontSize: 12, lineHeight: 18, fontFamily: MONO },
});

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  card: { borderWidth: 1, padding: 14, gap: 6 },
  control: { minHeight: 44, borderWidth: 1, paddingHorizontal: 12 },
  button: { alignItems: "center", justifyContent: "center" },
  // 16 px altı yazı, iOS Safari'de odaklanınca sayfayı yakınlaştırır.
  input: { fontSize: 16 },
  fieldLabel: { marginBottom: 4 },
  segmented: { flexDirection: "row", borderWidth: 1 },
  segment: { flex: 1, minHeight: 42, alignItems: "center", justifyContent: "center" },
  badge: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  section: { gap: 10 },
  loading: { padding: 24 },
});

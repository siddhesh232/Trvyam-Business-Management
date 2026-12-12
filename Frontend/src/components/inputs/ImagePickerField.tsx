import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { colors } from '../../constants/colors';
import { strings } from '../../constants/strings';
import { radius, spacing } from '../../theme/spacing';
import { PrimaryButton } from '../buttons/PrimaryButton';
import { AppText } from '../common/AppText';

/** What the person chose: a new image (base64) to upload, or a removal. */
export type PickedImage = { kind: 'new'; contentType: string; base64: string } | { kind: 'remove' } | null;

export const MAX_IMAGE_BYTES = 1024 * 1024;

interface ImagePickerFieldProps {
  label: string;
  hint?: string;
  /** Loads the image already stored on the server (edit); resolves to a data URI or null. */
  loadExisting?: () => Promise<string | null>;
  value: PickedImage;
  onChange: (value: PickedImage) => void;
  testID: string;
}

/** Choose / replace / remove an image. The picker shrinks it (max 600 px) so it stays under the server's 1 MB limit. */
export function ImagePickerField({ label, hint, loadExisting, value, onChange, testID }: ImagePickerFieldProps) {
  const [existing, setExisting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadExisting?.().then(uri => alive && setExisting(uri));
    return () => {
      alive = false;
    };
  }, [loadExisting]);

  const preview = value?.kind === 'new' ? `data:${value.contentType};base64,${value.base64}` : value?.kind === 'remove' ? null : existing;

  const choose = async () => {
    setError(null);
    const result = await launchImageLibrary({ mediaType: 'photo', includeBase64: true, maxWidth: 600, maxHeight: 600, quality: 0.8, selectionLimit: 1 });
    if (result.didCancel) {
      return;
    }
    if (result.errorCode || result.errorMessage) {
      setError(strings.businessAdmin.imageFailed);
      return;
    }
    const asset = result.assets?.[0];
    if (!asset?.base64) {
      setError(strings.businessAdmin.imageFailed);
      return;
    }
    // Go by the file's first bytes where they are recognised: the server checks them, and some phones report the type wrongly.
    const type = asset.base64.startsWith('iVBOR') || (!asset.base64.startsWith('/9j/') && asset.type === 'image/png') ? 'image/png' : 'image/jpeg';
    if (Math.floor((asset.base64.length * 3) / 4) > MAX_IMAGE_BYTES) {
      setError(strings.businessAdmin.imageTooBig);
      return;
    }
    onChange({ kind: 'new', contentType: type, base64: asset.base64 });
  };

  return (
    <View style={styles.wrapper}>
      <AppText variant="label" color="textMuted">
        {label}
      </AppText>
      {hint ? (
        <AppText variant="caption" color="textMuted">
          {hint}
        </AppText>
      ) : null}
      <View style={styles.box}>
        {preview ? <Image testID={`${testID}-preview`} source={{ uri: preview }} style={styles.image} resizeMode="contain" accessibilityLabel={label} /> : <AppText color="textMuted">{strings.businessAdmin.noImage}</AppText>}
      </View>
      <View style={styles.buttons}>
        <PrimaryButton title={preview ? strings.businessAdmin.changeImage : strings.businessAdmin.chooseImage} variant="secondary" onPress={choose} fullWidth={false} testID={`${testID}-choose`} />
        {preview ? <PrimaryButton title={strings.businessAdmin.removeImage} variant="ghost" onPress={() => onChange(value?.kind === 'new' && !existing ? null : { kind: 'remove' })} fullWidth={false} testID={`${testID}-remove`} /> : null}
      </View>
      {error ? (
        <AppText variant="caption" color="danger" testID={`${testID}-error`}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.lg, gap: spacing.xs },
  box: { height: 110, borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed', borderRadius: radius.md, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', marginVertical: spacing.xs },
  image: { width: '100%', height: '100%' },
  buttons: { flexDirection: 'row', gap: spacing.sm },
});

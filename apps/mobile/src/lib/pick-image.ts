import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';
import { errorMessage } from './api';

const MAX_WIDTH = 1080;

/** Resizes and re-encodes on the phone, so uploads stay small (well under the 5 MB limit). */
async function shrink(asset: ImagePicker.ImagePickerAsset) {
  let context = ImageManipulator.manipulate(asset.uri);
  if (asset.width > MAX_WIDTH) context = context.resize({ width: MAX_WIDTH });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
  return saved.uri;
}

/** Asks camera or library, lets the user crop, and resolves to a local file URI (or null if cancelled). */
export function pickImage(aspect: [number, number] = [1, 1]): Promise<string | null> {
  return new Promise((resolve) => {
    const launch = async (source: 'camera' | 'library') => {
      try {
        const options: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', allowsEditing: true, aspect, quality: 1 };
        if (source === 'camera') {
          const permission = await ImagePicker.requestCameraPermissionsAsync();
          if (!permission.granted) {
            Alert.alert('Camera access needed', 'Allow camera access in Settings to take product photos.');
            return resolve(null);
          }
        }
        const result =
          source === 'camera'
            ? await ImagePicker.launchCameraAsync(options)
            : await ImagePicker.launchImageLibraryAsync(options);
        const asset = result.canceled ? undefined : result.assets[0];
        resolve(asset ? await shrink(asset) : null);
      } catch (error) {
        Alert.alert('Could not load the photo', errorMessage(error));
        resolve(null);
      }
    };

    Alert.alert(
      'Add a photo',
      undefined,
      [
        { text: 'Take photo', onPress: () => void launch('camera') },
        { text: 'Choose from library', onPress: () => void launch('library') },
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
      ],
      { cancelable: true, onDismiss: () => resolve(null) },
    );
  });
}

import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, Image, Pressable, StyleSheet, Modal, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { User } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { uploadProfilePicture, getProfilePictureUrl } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { RecoilRoot } from 'recoil';

const styles = StyleSheet.create({
	container: {
		justifyContent: 'center',
	},
	avatarWrapper: {
		borderWidth: StyleSheet.hairlineWidth,
		borderColor: '#E5E7EB',
		overflow: 'hidden',
		backgroundColor: '#D1D5DB',
		justifyContent: 'center',
		alignItems: 'center',
		position: 'relative',
	},
	placeholder: {
		backgroundColor: '#D1D5DB',
		justifyContent: 'center',
		alignItems: 'center',
		overflow: 'hidden',
	},
	placeholderText: {
		fontSize: 36,
		color: '#9CA3AF',
		fontWeight: '600',
	},
	pencilBadge: {
		position: 'absolute',
		backgroundColor: '#FFFFFF',
		borderRadius: 999,
		padding: 2,
		elevation: 2,
		shadowColor: '#000',
		shadowOpacity: 0.15,
		shadowRadius: 2,
		shadowOffset: { width: 0, height: 1 },
	},
	modalOverlay: {
		flex: 1,
		backgroundColor: 'rgba(0,0,0,0.4)',
		justifyContent: 'flex-end',
	},
	sheet: {
		backgroundColor: '#FFFFFF',
		borderTopLeftRadius: 16,
		borderTopRightRadius: 16,
		paddingBottom: 16,
		elevation: 12,
		shadowColor: '#000',
		shadowOpacity: 0.2,
		shadowRadius: 12,
		shadowOffset: { width: 0, height: -2 },
	},
	sheetHandle: {
		alignSelf: 'center',
		width: 40,
		height: 4,
		borderRadius: 2,
		marginVertical: 8,
		backgroundColor: '#E5E7EB',
	},
	sheetTitle: {
		fontSize: 16,
		fontWeight: '600',
		paddingHorizontal: 16,
		paddingBottom: 8,
		color: '#111827',
	},
	sheetItem: {
		paddingHorizontal: 16,
		paddingVertical: 14,
	},
	sheetItemText: {
		fontSize: 16,
		color: '#111827',
	},
	removeText: {
		color: '#DC2626',
		fontWeight: '600',
	},
	cancelBtn: {
		marginTop: 4,
		backgroundColor: '#F3F4F6',
		marginHorizontal: 12,
		borderRadius: 10,
		alignItems: 'center',
		paddingVertical: 12,
	},
	cancelBtnText: {
		fontSize: 16,
		color: '#111827',
		fontWeight: '600',
	},
	previewOverlay: {
		flex: 1,
		backgroundColor: 'rgba(0,0,0,0.4)',
		justifyContent: 'center',
		padding: 20,
	},
	previewCard: {
		backgroundColor: '#FFFFFF',
		borderRadius: 16,
		padding: 16,
		elevation: 10,
		shadowColor: '#000',
		shadowOpacity: 0.18,
		shadowRadius: 10,
		shadowOffset: { width: 0, height: 2 },
	},
	previewTitle: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827',
	},
	fullscreen: {
		flex: 1,
		backgroundColor: '#FFFFFF',
	},
	previewTopBar: {
		height: 56,
		paddingHorizontal: 16,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		borderBottomColor: '#E5E7EB',
		borderBottomWidth: StyleSheet.hairlineWidth,
	},
	previewBody: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#000',
	},
	previewImage: {
		width: '100%',
		height: '100%',
	},
	previewHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 8,
	},
	headerRight: {
		flexDirection: 'row',
		alignItems: 'center',
	},
	headerAction: {
		color: '#111827',
		fontWeight: '600',
		fontSize: 14,
	},
	headerPrimary: {
		color: '#2563EB',
		fontWeight: '700',
		fontSize: 14,
	},
	actionsRow: {
		flexDirection: 'row',
		gap: 12,
		justifyContent: 'flex-end',
	},
	btn: {
		minWidth: 96,
		paddingVertical: 10,
		paddingHorizontal: 14,
		borderRadius: 10,
		alignItems: 'center',
	},
	btnPrimary: {
		backgroundColor: '#2563EB',
	},
	btnPrimaryLabel: {
		color: '#FFFFFF',
		fontWeight: '600',
	},
	btnSecondary: {
		backgroundColor: '#E5E7EB',
	},
	btnSecondaryLabel: {
		color: '#111827',
		fontWeight: '600',
	},
	inlineActions: {
		flexDirection: 'row',
		gap: 8,
		marginTop: 10,
		alignItems: 'center',
		justifyContent: 'center',
	},
	inlineBtn: {
		paddingVertical: 8,
		paddingHorizontal: 14,
		borderRadius: 10,
	},
	inlineSecondary: {
		backgroundColor: '#E5E7EB',
	},
	inlineNeutral: {
		backgroundColor: '#EEF2FF',
	},
	inlinePrimary: {
		backgroundColor: '#2563EB',
	},
	inlineSecondaryLabel: {
		color: '#111827',
		fontWeight: '600',
	},
	inlineNeutralLabel: {
		color: '#1E40AF',
		fontWeight: '700',
	},
	inlinePrimaryLabel: {
		color: '#FFFFFF',
		fontWeight: '700',
	},
	editorContainer: {
		flex: 1,
		backgroundColor: '#000',
	},
});

export type ProfileAvatarProps = {
	// Current avatar relative or absolute URL; undefined shows placeholder
	avatarUrl?: string;
	// Optional: called after a successful save with the new absolute URL
	onSaved?: (url: string) => void;
	// Optional: size of the avatar circle
	size?: number;
	// Optional: disable camera option
	disableCamera?: boolean;
};

// Pencil icon badge SVG-like using simple View composition for minimal dep footprint
const PencilBadge = ({ size = 22 }: { size?: number }) => {
	return (
		<View style={{ backgroundColor: '#2563EB', justifyContent: 'center', alignItems: 'center', width: size, height: size, borderRadius: size / 2 }}>
			<View style={{ width: 10, height: 2, backgroundColor: '#FFFFFF', borderRadius: 1, transform: [{ rotate: '-45deg' }] }} />
			<View style={{ width: 0, height: 0, borderLeftWidth: 4, borderRightWidth: 0, borderTopWidth: 6, borderLeftColor: '#FFFFFF', borderTopColor: 'transparent', borderRightColor: 'transparent', marginTop: -2, marginLeft: 8, transform: [{ rotate: '-45deg' }] }} />
		</View>
	);
};

export const ProfileAvatar: React.FC<ProfileAvatarProps> = ({ avatarUrl, onSaved, size = 100, disableCamera }) => {
	const { user: authUser, setUserState } = useAuth();
	const { showToast } = useToast();
	const [avatar, setAvatar] = useState<string | undefined>(avatarUrl ? getProfilePictureUrl(avatarUrl) : undefined);
	const [tempAvatar, setTempAvatar] = useState<string | undefined>(undefined);
	const [modalVisible, setModalVisible] = useState(false);
	const [previewVisible, setPreviewVisible] = useState(false);
	const [editorVisible, setEditorVisible] = useState(false);
	const [ImageEditorComp, setImageEditorComp] = useState<any | null>(null);
	const diameter = size;

	const openActionSheet = useCallback(() => {
		setModalVisible(true);
	}, []);

	const closeActionSheet = useCallback(() => {
		setModalVisible(false);
	}, []);

	const requestMediaPermission = useCallback(async () => {
		const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
		if (status !== 'granted') {
			return false;
		}
		return true;
	}, []);

	const requestCameraPermission = useCallback(async () => {
		const { status } = await ImagePicker.requestCameraPermissionsAsync();
		if (status !== 'granted') {
			return false;
		}
		return true;
	}, []);

	// Choose from Gallery
	const handleChooseFromGallery = useCallback(async () => {
		const ok = await requestMediaPermission();
		if (!ok) return;
		const result = await ImagePicker.launchImageLibraryAsync({
			mediaTypes: ImagePicker.MediaTypeOptions.Images,
			allowsEditing: false, // do not default to crop
			quality: 0.9,
		});
		if (!result.canceled && result.assets?.[0]?.uri) {
			setTempAvatar(result.assets[0].uri);
			setPreviewVisible(true);
			closeActionSheet();
		}
	}, [closeActionSheet, requestMediaPermission]);

	// Take Photo
	const handleTakePhoto = useCallback(async () => {
		if (disableCamera) return;
		const ok = await requestCameraPermission();
		if (!ok) return;
		const result = await ImagePicker.launchCameraAsync({
			allowsEditing: false, // do not default to crop
			quality: 0.9,
		});
		if (!result.canceled && result.assets?.[0]?.uri) {
			setTempAvatar(result.assets[0].uri);
			setPreviewVisible(true);
			closeActionSheet();
		}
	}, [closeActionSheet, disableCamera, requestCameraPermission]);

	// On-demand crop: open editor on the currently selected image (native only); never re-open picker.
	const handleCrop = useCallback(async () => {
		if (!tempAvatar) {
			showToast('Select an image first', 'info');
			return;
		}
		if (Platform.OS === 'web') {
			showToast('Crop is available on mobile only', 'info');
			return;
		}
		try {
			// Use require to avoid dynamic import resolution issues
			// eslint-disable-next-line @typescript-eslint/no-var-requires
			const req = require('expo-image-editor');
			const Comp = (req as any)?.ImageEditor || (req as any)?.default;
			if (Comp) {
				setImageEditorComp(() => Comp);
				setEditorVisible(true);
				return;
			}
			showToast('Image editor unavailable', 'error');
		} catch (e) {
			showToast('Failed to open editor', 'error');
		}
	}, [tempAvatar, showToast]);

	// Remove Photo (stage removal; no modal)
	const handleRemovePhoto = useCallback(() => {
		setTempAvatar('');
		closeActionSheet();
	}, [closeActionSheet]);

	// Cancel preview -> revert
	const handleCancel = useCallback(() => {
		setTempAvatar(undefined);
		setPreviewVisible(false);
	}, []);

	// Save preview -> optimistic UI + upload
	const handleSave = useCallback(async () => {
		// Important: Optimistically update UI
		const previous = avatar;
		const next = tempAvatar; // '' => remove, string path => new image
		setAvatar(next);
		setPreviewVisible(false);

		try {
			if (typeof next === 'string' && next.length > 0) {
				// Upload to backend; returns { profile_picture_url }
				const result = await uploadProfilePicture(next);
				const absolute = getProfilePictureUrl(result.profile_picture_url) || result.profile_picture_url;
				setAvatar(absolute);
				onSaved?.(absolute);
				if (authUser) {
					setUserState({ ...authUser, profile_picture_url: result.profile_picture_url });
				}
				showToast('Profile picture updated', 'success');
			} else {
				// Removing photo: persist by sending a special empty upload (optional)
				// If backend supports removal via a dedicated endpoint, wire it here.
				onSaved?.('');
				showToast('Profile picture removed', 'info');
			}
		} catch (e) {
			// Revert on failure
			setAvatar(previous);
			setPreviewVisible(false);
			showToast('Failed to update profile picture', 'error');
		}
	}, [avatar, onSaved, tempAvatar]);

	const hasAvatar = useMemo(() => !!avatar, [avatar]);
	const hasPendingChange = useMemo(() => tempAvatar !== undefined, [tempAvatar]);

	return (
		<View style={[styles.container, { width: diameter, alignItems: 'center' }]}>
			<Pressable onPress={openActionSheet} accessibilityRole="button" accessibilityLabel="Edit profile picture">
				<View style={[styles.avatarWrapper, { width: diameter, height: diameter, borderRadius: diameter / 2 }]}>
					{hasPendingChange ? (
						(
							(tempAvatar && tempAvatar.length > 0) ? (
								<Image source={{ uri: tempAvatar }} style={{ width: diameter, height: diameter, borderRadius: diameter / 2 }} />
							) : (
								<View style={[styles.placeholder, { width: diameter, height: diameter, borderRadius: diameter / 2 }]}>
									<View style={{ marginTop: diameter * 0.15 }}>
										<User
											size={diameter * 0.85}
											{...({ color: '#FFFFFF', fill: '#FFFFFF', strokeWidth: 0 } as any)}
										/>
									</View>
								</View>
							)
						)
					) : hasAvatar ? (
						<Image source={{ uri: avatar }} style={{ width: diameter, height: diameter, borderRadius: diameter / 2 }} />
					) : (
						<View style={[styles.placeholder, { width: diameter, height: diameter, borderRadius: diameter / 2 }]}>
							<View style={{ marginTop: diameter * 0.15 }}>
								<User
									size={diameter * 0.85}
									{...({ color: '#FFFFFF', fill: '#FFFFFF', strokeWidth: 0 } as any)}
								/>
							</View>
						</View>
					)}
					<View style={[styles.pencilBadge, { right: 4, bottom: 4 }]}>
						<PencilBadge />
					</View>
				</View>
			</Pressable>

			{/* Full-screen preview after selecting */}
			<Modal
				visible={previewVisible}
				animationType="slide"
				transparent={false}
				onRequestClose={handleCancel}
			>
				<SafeAreaView style={styles.fullscreen} edges={['top', 'bottom']}>
					<View style={styles.previewTopBar}>
						<Pressable onPress={handleCancel} hitSlop={8}>
							<Text style={styles.headerAction}>Cancel</Text>
						</Pressable>
						<Text style={styles.previewTitle}>Preview</Text>
						<View style={styles.headerRight}>
							{(Platform.OS !== 'web') && tempAvatar ? (
								<Pressable onPress={handleCrop} hitSlop={8} style={{ marginRight: 12 }}>
									<Text style={styles.headerAction}>Crop</Text>
								</Pressable>
							) : null}
							<Pressable onPress={handleSave} hitSlop={8}>
								<Text style={styles.headerPrimary}>Save</Text>
							</Pressable>
						</View>
					</View>
					<View style={styles.previewBody}>
						{typeof tempAvatar === 'string' ? (
							<Image source={{ uri: tempAvatar }} style={styles.previewImage} resizeMode="contain" />
						) : null}
					</View>
				</SafeAreaView>
			</Modal>

			{/* In-place crop editor modal (native only, lazy-loaded) */}
			{ImageEditorComp && (
				<Modal visible={editorVisible} animationType="slide" transparent={false} onRequestClose={() => setEditorVisible(false)}>
					<SafeAreaView style={styles.editorContainer} edges={['top', 'bottom']}>
						{tempAvatar ? (
							<RecoilRoot>
								<ImageEditorComp
									imageUri={tempAvatar}
									fixedCropAspectRatio={1}
									minimumCropDimensions={{ width: 100, height: 100 }}
									onEditingComplete={async (result: any) => {
										if (typeof result === 'string') {
											setTempAvatar(result);
										}
										setEditorVisible(false);
									}}
									onCloseEditor={() => setEditorVisible(false)}
								/>
							</RecoilRoot>
						) : null}
					</SafeAreaView>
				</Modal>
			)}

			{/* Bottom Sheet Modal: Choose options */}
			<Modal
				visible={modalVisible}
				animationType="slide"
				transparent
				onRequestClose={closeActionSheet}
			>
				<View style={styles.modalOverlay}>
					<View style={styles.sheet}>
						<View style={styles.sheetHandle} />
						<Text style={styles.sheetTitle}>Profile photo</Text>
						<Pressable style={styles.sheetItem} onPress={handleChooseFromGallery}>
							<Text style={styles.sheetItemText}>Choose from Gallery</Text>
						</Pressable>
						{!disableCamera && (
							<Pressable style={styles.sheetItem} onPress={handleTakePhoto}>
								<Text style={styles.sheetItemText}>Take Photo</Text>
							</Pressable>
						)}
						{hasAvatar && (
							<Pressable style={styles.sheetItem} onPress={handleRemovePhoto}>
								<Text style={[styles.sheetItemText, styles.removeText]}>Remove Photo</Text>
							</Pressable>
						)}
						<Pressable style={styles.cancelBtn} onPress={closeActionSheet}>
							<Text style={styles.cancelBtnText}>Cancel</Text>
						</Pressable>
					</View>
				</View>
			</Modal>

			{/* No preview modal; inline actions are shown when pending */}
		</View>
	);
};

export default ProfileAvatar;

/* moved styles to top */
// dead block removed
/* container: {
	justifyContent: 'center',
},
avatarWrapper: {
	borderWidth: StyleSheet.hairlineWidth,
	borderColor: '#E5E7EB',
	overflow: 'hidden',
	backgroundColor: '#F3F4F6',
	justifyContent: 'center',
	alignItems: 'center',
	position: 'relative',
},
placeholder: {
	backgroundColor: '#E5E7EB',
	justifyContent: 'center',
	alignItems: 'center',
},
placeholderText: {
	fontSize: 36,
	color: '#9CA3AF',
	fontWeight: '600',
},
pencilBadge: {
	position: 'absolute',
	backgroundColor: '#FFFFFF',
	borderRadius: 999,
	padding: 2,
	elevation: 2,
	shadowColor: '#000',
	shadowOpacity: 0.15,
	shadowRadius: 2,
	shadowOffset: { width: 0, height: 1 },
},
pencilContainer: {
	backgroundColor: '#2563EB',
	justifyContent: 'center',
	alignItems: 'center',
},
pencilShaft: {
	width: 10,
	height: 2,
	backgroundColor: '#FFFFFF',
	borderRadius: 1,
	transform: [{ rotate: '-45deg' }],
},
pencilTip: {
	width: 0,
	height: 0,
	borderLeftWidth: 4,
	borderRightWidth: 0,
	borderTopWidth: 6,
	borderLeftColor: '#FFFFFF',
	borderTopColor: 'transparent',
	borderRightColor: 'transparent',
	marginTop: -2,
	marginLeft: 8,
	transform: [{ rotate: '-45deg' }],
},
modalOverlay: {
	flex: 1,
	backgroundColor: 'rgba(0,0,0,0.4)',
	justifyContent: 'flex-end',
},
sheet: {
	backgroundColor: '#FFFFFF',
	borderTopLeftRadius: 16,
	borderTopRightRadius: 16,
	paddingBottom: 16,
	elevation: 12,
	shadowColor: '#000',
	shadowOpacity: 0.2,
	shadowRadius: 12,
	shadowOffset: { width: 0, height: -2 },
},
sheetHandle: {
	alignSelf: 'center',
	width: 40,
	height: 4,
	borderRadius: 2,
	marginVertical: 8,
	backgroundColor: '#E5E7EB',
},
sheetTitle: {
	fontSize: 16,
	fontWeight: '600',
	paddingHorizontal: 16,
	paddingBottom: 8,
	color: '#111827',
},
sheetItem: {
	paddingHorizontal: 16,
	paddingVertical: 14,
},
sheetItemText: {
	fontSize: 16,
	color: '#111827',
},
removeText: {
	color: '#DC2626',
	fontWeight: '600',
},
cancelBtn: {
	marginTop: 4,
	backgroundColor: '#F3F4F6',
	marginHorizontal: 12,
	borderRadius: 10,
	alignItems: 'center',
	paddingVertical: 12,
},
cancelBtnText: {
	fontSize: 16,
	color: '#111827',
	fontWeight: '600',
},
previewOverlay: {
	flex: 1,
	backgroundColor: 'rgba(0,0,0,0.4)',
	justifyContent: 'center',
	padding: 20,
},
previewCard: {
	backgroundColor: '#FFFFFF',
	borderRadius: 16,
	padding: 16,
	elevation: 10,
	shadowColor: '#000',
	shadowOpacity: 0.18,
	shadowRadius: 10,
	shadowOffset: { width: 0, height: 2 },
},
previewTitle: {
	fontSize: 16,
	fontWeight: '600',
	color: '#111827',
},
fullscreen: {
	flex: 1,
	backgroundColor: '#FFFFFF',
},
previewTopBar: {
	height: 56,
	paddingHorizontal: 16,
	flexDirection: 'row',
	alignItems: 'center',
	justifyContent: 'space-between',
	borderBottomColor: '#E5E7EB',
	borderBottomWidth: StyleSheet.hairlineWidth,
},
previewBody: {
	flex: 1,
	alignItems: 'center',
	justifyContent: 'center',
	backgroundColor: '#000',
},
previewImage: {
	width: '100%',
	height: '100%',
},
previewHeader: {
	flexDirection: 'row',
	alignItems: 'center',
	justifyContent: 'space-between',
	marginBottom: 8,
},
headerRight: {
	flexDirection: 'row',
	alignItems: 'center',
},
headerAction: {
	color: '#111827',
	fontWeight: '600',
	fontSize: 14,
},
headerPrimary: {
	color: '#2563EB',
	fontWeight: '700',
	fontSize: 14,
},
actionsRow: {
	flexDirection: 'row',
	gap: 12,
	justifyContent: 'flex-end',
},
btn: {
	minWidth: 96,
	paddingVertical: 10,
	paddingHorizontal: 14,
	borderRadius: 10,
	alignItems: 'center',
},
btnPrimary: {
	backgroundColor: '#2563EB',
},
btnPrimaryLabel: {
	color: '#FFFFFF',
	fontWeight: '600',
},
btnSecondary: {
	backgroundColor: '#E5E7EB',
},
btnSecondaryLabel: {
	color: '#111827',
	fontWeight: '600',
},
inlineActions: {
		flexDirection: 'row',
		gap: 8,
		marginTop: 10,
		alignItems: 'center',
		justifyContent: 'center',
  },
  inlineBtn: {
		paddingVertical: 8,
		paddingHorizontal: 14,
		borderRadius: 10,
  },
  inlineSecondary: {
		backgroundColor: '#E5E7EB',
  },
  inlineNeutral: {
		backgroundColor: '#EEF2FF',
  },
  inlinePrimary: {
		backgroundColor: '#2563EB',
  },
  inlineSecondaryLabel: {
		color: '#111827',
		fontWeight: '600',
  },
  inlineNeutralLabel: {
		color: '#1E40AF',
		fontWeight: '700',
  },
  inlinePrimaryLabel: {
		color: '#FFFFFF',
		fontWeight: '700',
  },
editorContainer: {
	flex: 1,
	backgroundColor: '#000',
},
}); */

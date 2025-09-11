import { auth } from '../firebase/firebaseConfig';

/**
 * Uploads a file to Cloudinary.
 *
 * @param {File} file The file to upload.
 * @param {string} preset The Cloudinary upload preset to use.
 * @returns {Promise<string>} The public URL of the uploaded file.
 */
export const uploadToCloudinary = async (file, preset) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', preset);
  
  // Explicitly set the resource_type to 'auto' to let Cloudinary decide
  // This is more robust than trying to determine the type on the client-side
  formData.append('resource_type', 'auto');

  const CLOUDINARY_URL = `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/auto/upload`;

  const response = await fetch(CLOUDINARY_URL, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Error uploading to Cloudinary: ${errorData.error.message}`);
  }

  const data = await response.json();
  return data.secure_url;
};

/**
 * Uploads a suggestion attachment to Cloudinary.
 *
 * @param {File} file The attachment file to upload.
 * @returns {Promise<string>} The public URL of the uploaded attachment.
 */
export const uploadSuggestionAttachment = async (file) => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('User is not authenticated.');
  }

  return uploadToCloudinary(file, 'suggestion_attachments');
};

/**
 * Uploads a user's profile picture to Cloudinary.
 *
 * @param {File} file The profile picture file to upload.
 * @returns {Promise<string>} The public URL of the uploaded profile picture.
 */
export const uploadProfilePicture = async (file) => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('User is not authenticated.');
  }

  return uploadToCloudinary(file, 'profile_pictures');
};

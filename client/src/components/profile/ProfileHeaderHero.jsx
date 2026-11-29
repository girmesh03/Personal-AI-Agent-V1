/**
 * @module components/profile/ProfileHeaderHero
 * @description User identity hero banner executing Option A Direct-to-Cloudinary Signed Upload
 * (`403 CLOUDINARY_NOT_CONFIGURED` fail-closed handling via Protocol 72), avatar optimization,
 * V0 breadcrumbs/camera-badge proportioning, and conditional position badge (Protocols 43, 67, 71).
 */

import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { alpha } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import {
  useCreateAvatarSignatureMutation,
  useRemoveAvatarMutation,
  useUpdateAvatarMutation,
} from '../../redux/features/userSlice.js';
import { getAvatarUrl, getInitials } from '../../utils/avatarUtils.js';
import { optimizeAvatarImage } from '../../utils/imageOptimizer.js';
import {
  AVATAR_CONSTANTS,
  CLOUDINARY_UPLOAD_BASE_URL,
  PROFILE_TABS,
  ROUTES,
} from '../../utils/constants.js';

/**
 * Displays left-aligned breadcrumbs, compact avatar management hero card, and identity status badges cleanly.
 *
 * @component ProfileHeaderHero
 * @param {object} props
 * @param {Record<string, any>|null} props.user - Active user profile document.
 * @param {string} [props.activeTabLabel] - Active profile tab label shown in breadcrumb trail.
 * @returns {JSX.Element} Profile hero header.
 */
export const ProfileHeaderHero = ({ user, activeTabLabel }) => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const [createAvatarSignature] = useCreateAvatarSignatureMutation();
  const [updateAvatar, { isLoading: isSavingAvatar }] = useUpdateAvatarMutation();
  const [removeAvatar, { isLoading: isRemovingAvatar }] = useRemoveAvatarMutation();

  const isBusy = isUploadingAvatar || isSavingAvatar || isRemovingAvatar;
  const cloudinaryActive =
    Boolean(user?.integrations?.cloudinary?.connected) &&
    user?.integrations?.cloudinary?.enabled !== false;

  const fullName =
    user?.fullName || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'User';
  const initials = getInitials(user);

  const handleTriggerFilePicker = () => {
    if (isBusy) return;
    if (!cloudinaryActive) {
      toast.info(
        'Connect and enable BYOK Cloudinary under Cloud Workspace before uploading an avatar.',
        { toastId: 'cloudinary-avatar-required' }
      );
      navigate(`${ROUTES.PROFILE}?tab=${PROFILE_TABS.CLOUD_INTEGRATIONS}`);
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event) => {
    const selectedFile = event.target.files?.[0];
    event.target.value = '';
    if (!selectedFile) return;

    if (!selectedFile.type?.startsWith('image/')) {
      toast.error('Please select a valid image file (PNG, JPEG, WebP).');
      return;
    }
    if (selectedFile.size > AVATAR_CONSTANTS.MAX_SIZE_BYTES) {
      toast.error('Image size must be 5 MB or less.');
      return;
    }

    setIsUploadingAvatar(true);
    try {
      const optimized = await optimizeAvatarImage(selectedFile);
      const signed = await createAvatarSignature({ folder: AVATAR_CONSTANTS.CLOUDINARY_FOLDER }).unwrap();

      const formData = new FormData();
      formData.append('file', optimized.blob, optimized.fileName);
      formData.append('api_key', signed.apiKey);
      formData.append('timestamp', String(signed.timestamp));
      formData.append('signature', signed.signature);
      formData.append('folder', signed.folder);

      const uploadRes = await fetch(
        `${CLOUDINARY_UPLOAD_BASE_URL}/${encodeURIComponent(signed.cloudName)}/image/upload`,
        {
          method: 'POST',
          body: formData,
        }
      );

      const uploadJson = await uploadRes.json().catch(() => null);
      if (!uploadRes.ok || !uploadJson?.secure_url || !uploadJson?.public_id) {
        throw new Error(uploadJson?.error?.message || 'Direct upload to Cloudinary failed.');
      }

      await updateAvatar({
        avatar: uploadJson.secure_url,
        avatarPublicId: uploadJson.public_id,
      }).unwrap();

      toast.success('Profile photo updated.');
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Failed to update profile photo.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (isBusy || !user?.avatar) return;
    try {
      await removeAvatar().unwrap();
      toast.success('Profile photo removed.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to remove profile photo.');
    }
  };

  return (
    <Box sx={{ mb: { xs: 2, sm: 2.5 } }}>
      <Breadcrumbs
        separator={<NavigateNextIcon fontSize="small" sx={{ color: 'text.disabled' }} />}
        aria-label="Breadcrumb navigation"
        sx={{ mb: 1.5 }}
      >
        <Typography
          component={Link}
          to={ROUTES.DASHBOARD}
          variant="caption"
          color="text.secondary"
          sx={{
            fontWeight: 500,
            fontSize: { xs: '0.75rem', sm: '0.8125rem' },
            textDecoration: 'none',
            '&:hover': { textDecoration: 'underline' },
          }}
        >
          Dashboard
        </Typography>
        <Typography
          variant="caption"
          color={activeTabLabel ? 'text.secondary' : 'text.primary'}
          sx={{
            fontWeight: activeTabLabel ? 500 : 600,
            fontSize: { xs: '0.75rem', sm: '0.8125rem' },
          }}
        >
          Profile &amp; Settings
        </Typography>
        {activeTabLabel ? (
          <Typography
            variant="caption"
            color="text.primary"
            sx={{
              fontWeight: 600,
              fontSize: { xs: '0.75rem', sm: '0.8125rem' },
            }}
          >
            {activeTabLabel}
          </Typography>
        ) : null}
      </Breadcrumbs>

      <Card variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
        <CardContent>
          <Stack
            direction="row"
            spacing={{ xs: 1.5, sm: 2.25 }}
            sx={{ alignItems: 'flex-start' }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              aria-label="Select avatar image file"
              onChange={handleFileChange}
            />

            <Badge
              overlap="circular"
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              badgeContent={
                <Tooltip
                  title={
                    cloudinaryActive
                      ? 'Change profile photo'
                      : 'Connect & enable Cloudinary under Cloud Workspace first'
                  }
                >
                  <span>
                    <IconButton
                      size="small"
                      disabled={isBusy}
                      onClick={handleTriggerFilePicker}
                      aria-label="Change profile photo"
                      sx={{
                        width: { xs: 24, sm: 28 },
                        height: { xs: 24, sm: 28 },
                        p: 0.5,
                        bgcolor: 'background.paper',
                        color: 'text.primary',
                        border: 1,
                        borderColor: 'divider',
                        borderRadius: '50%',
                        boxShadow: 1,
                        '&:hover': { bgcolor: 'action.hover' },
                      }}
                    >
                      <PhotoCameraIcon sx={{ fontSize: { xs: 13, sm: 15 } }} />
                    </IconButton>
                  </span>
                </Tooltip>
              }
            >
              <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                <Avatar
                  src={getAvatarUrl(user?.avatar) || undefined}
                  alt={fullName}
                  sx={{
                    width: { xs: 56, sm: 68 },
                    height: { xs: 56, sm: 68 },
                    fontSize: { xs: '1.2rem', sm: '1.45rem' },
                    fontWeight: 700,
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    border: 2,
                    borderColor: 'divider',
                    flexShrink: 0,
                  }}
                >
                  {initials}
                </Avatar>
                {isBusy ? (
                  <Box
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: (theme) => alpha(theme.palette.common.black, 0.45),
                    }}
                  >
                    <CircularProgress size={22} sx={{ color: 'common.white' }} />
                  </Box>
                ) : null}
              </Box>
            </Badge>

            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}
              >
                <Typography
                  variant="h6"
                  color="text.primary"
                  noWrap
                  sx={{
                    fontWeight: 700,
                    fontSize: { xs: '1rem', sm: '1.2rem' },
                    lineHeight: 1.25,
                  }}
                >
                  {fullName}
                </Typography>

                {user?.avatar ? (
                  <Tooltip title="Remove profile photo">
                    <IconButton
                      size="small"
                      color="error"
                      onClick={handleRemoveAvatar}
                      disabled={isBusy}
                      aria-label="Remove profile photo"
                      sx={{
                        width: 28,
                        height: 28,
                        border: 'none',
                        bgcolor: 'transparent',
                        '&:hover': { bgcolor: 'action.hover' },
                      }}
                    >
                      <DeleteOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                ) : null}
              </Stack>

              <Typography
                variant="body2"
                color="text.secondary"
                noWrap
                sx={{ fontSize: { xs: '0.78rem', sm: '0.84rem' }, mb: 0.75 }}
              >
                {user?.email || ''}
              </Typography>

              <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
                {user?.position ? (
                  <Chip
                    size="small"
                    variant="outlined"
                    label={user.position}
                    sx={{
                      fontWeight: 500,
                      height: 'auto',
                      minHeight: 22,
                      maxHeight: 'none',
                      '& .MuiChip-label': { whiteSpace: 'normal', wordBreak: 'break-word' },
                    }}
                  />
                ) : null}
                <Chip
                  size="small"
                  variant="filled"
                  color="primary"
                  icon={<SmartToyOutlinedIcon fontSize="small" />}
                  label="Personal AI Agent Active"
                  sx={{
                    fontWeight: 600,
                    height: 'auto',
                    minHeight: 22,
                    maxHeight: 'none',
                  }}
                />
              </Stack>
            </Box>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
};

export default ProfileHeaderHero;

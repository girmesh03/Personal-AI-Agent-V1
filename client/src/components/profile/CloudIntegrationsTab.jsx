/**
 * @module components/profile/CloudIntegrationsTab
 * @description Composes BYOK Cloudinary and Google Drive OAuth cards cleanly inside the Cloud Integrations tab,
 * handling OAuth callback status params via React Router `setSearchParams` (Protocols 66, 72, 73).
 */

import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'react-toastify';
import Stack from '@mui/material/Stack';
import CloudinaryIntegrationCard from './CloudinaryIntegrationCard.jsx';
import GoogleDriveIntegrationCard from './GoogleDriveIntegrationCard.jsx';
import { PROFILE_TABS } from '../../utils/constants.js';

/**
 * Cloud storage integrations workspace tab hosting Cloudinary and Google Drive controls.
 *
 * @component CloudIntegrationsTab
 * @param {object} props
 * @param {Record<string, any>|null} props.user - Active user profile document.
 * @returns {JSX.Element} Stacked cloud connector cards.
 */
export const CloudIntegrationsTab = ({ user }) => {
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const googleAuth = searchParams.get('google_auth');
    if (!googleAuth) return;

    if (googleAuth === 'connected') {
      toast.success('Google Drive connected successfully.', { toastId: 'drive-oauth-connected' });
    } else if (googleAuth === 'denied') {
      toast.info('Google Drive authorization was cancelled.', { toastId: 'drive-oauth-denied' });
    } else {
      toast.error('Unable to finish Google Drive connection.', { toastId: 'drive-oauth-error' });
    }

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('google_auth');
    if (!nextParams.has('tab')) {
      nextParams.set('tab', PROFILE_TABS.CLOUD_INTEGRATIONS);
    }
    setSearchParams(nextParams, { replace: true });
  }, [searchParams, setSearchParams]);

  return (
    <Stack spacing={3}>
      <CloudinaryIntegrationCard user={user} />
      <GoogleDriveIntegrationCard user={user} />
    </Stack>
  );
};

export default CloudIntegrationsTab;

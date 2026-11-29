/**
 * @module pages/Profile
 * @description User Profile, Security, AI Agent Configuration, User Directives & Templates,
 * Cloud Workspace, and Telegram Channels workspace matching V0 canvas & tabs geometry (Protocols 6, 7, 65, 71, 73).
 */

import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router';
import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import CloudQueueIcon from '@mui/icons-material/CloudQueue';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PersonIcon from '@mui/icons-material/Person';
import RuleIcon from '@mui/icons-material/Rule';
import SendIcon from '@mui/icons-material/Send';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import CloudIntegrationsTab from '../components/profile/CloudIntegrationsTab.jsx';
import ProfileAccountTab from '../components/profile/ProfileAccountTab.jsx';
import ProfileAgentConfigTab from '../components/profile/ProfileAgentConfigTab.jsx';
import ProfileDirectivesTab from '../components/profile/ProfileDirectivesTab.jsx';
import ProfileHeaderHero from '../components/profile/ProfileHeaderHero.jsx';
import ProfileSecurityTab from '../components/profile/ProfileSecurityTab.jsx';
import ProfileTelegramTab from '../components/profile/ProfileTelegramTab.jsx';
import { selectCurrentUser } from '../redux/features/authSlice.js';
import { PROFILE_TABS } from '../utils/constants.js';

/**
 * Maps URL `?tab=` slugs cleanly to active tab indices.
 * @constant
 * @type {Readonly<Record<string, number>>}
 */
const TAB_INDEX_MAP = Object.freeze({
  [PROFILE_TABS.ACCOUNT]: 0,
  [PROFILE_TABS.SECURITY]: 1,
  [PROFILE_TABS.AI_AGENT]: 2,
  [PROFILE_TABS.DIRECTIVES]: 3,
  [PROFILE_TABS.CLOUD_INTEGRATIONS]: 4,
  [PROFILE_TABS.TELEGRAM]: 5,
});

/**
 * Maps numeric tab indices cleanly back to URL `?tab=` query slugs.
 * @constant
 * @type {Readonly<Record<number, string>>}
 */
const TAB_NAME_MAP = Object.freeze({
  0: PROFILE_TABS.ACCOUNT,
  1: PROFILE_TABS.SECURITY,
  2: PROFILE_TABS.AI_AGENT,
  3: PROFILE_TABS.DIRECTIVES,
  4: PROFILE_TABS.CLOUD_INTEGRATIONS,
  5: PROFILE_TABS.TELEGRAM,
});

const TAB_ITEMS = [
  { key: PROFILE_TABS.ACCOUNT, label: 'Account Profile', icon: <PersonIcon fontSize="small" /> },
  { key: PROFILE_TABS.SECURITY, label: 'Security & Password', icon: <LockOutlinedIcon fontSize="small" /> },
  { key: PROFILE_TABS.AI_AGENT, label: 'AI Agent & Inference', icon: <SmartToyOutlinedIcon fontSize="small" /> },
  { key: PROFILE_TABS.DIRECTIVES, label: 'User Directives & Templates', icon: <RuleIcon fontSize="small" /> },
  { key: PROFILE_TABS.CLOUD_INTEGRATIONS, label: 'Cloud Workspace', icon: <CloudQueueIcon fontSize="small" /> },
  { key: PROFILE_TABS.TELEGRAM, label: 'Telegram Channels', icon: <SendIcon fontSize="small" /> },
];

/**
 * Full Profile & Integrations workspace synchronized cleanly with URL query parameters.
 *
 * @component Profile
 * @returns {JSX.Element} Tabbed Profile workspace.
 */
export const Profile = () => {
  const user = useSelector(selectCurrentUser);
  const [searchParams, setSearchParams] = useSearchParams();

  const tabParam = searchParams.get('tab');
  const activeTab = useMemo(() => {
    if (tabParam && TAB_INDEX_MAP[tabParam] !== undefined) {
      return TAB_INDEX_MAP[tabParam];
    }
    return 0;
  }, [tabParam]);

  const handleTabChange = (_event, newIndex) => {
    const tabName = TAB_NAME_MAP[newIndex] || PROFILE_TABS.ACCOUNT;
    setSearchParams({ tab: tabName }, { replace: true });
  };

  return (
    <Box
      sx={{
        width: '100%',
        minHeight: '100%',
        p: { xs: 1.5, sm: 2.5, md: 3.5 },
        bgcolor: 'background.default',
      }}
    >
      <Box sx={{ maxWidth: 960, mx: 'auto' }}>
        <ProfileHeaderHero user={user} activeTabLabel={TAB_ITEMS[activeTab]?.label} />

        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: { xs: 2, sm: 3 } }}>
          <Tabs
            value={activeTab}
            onChange={handleTabChange}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            aria-label="Profile and Governance Tabs"
            sx={{
              '& .MuiTabs-scrollButtons.Mui-disabled': {
                opacity: 0.25,
              },
            }}
          >
            {TAB_ITEMS.map((tab, index) => (
              <Tab
                key={tab.key}
                id={`profile-tab-${index}`}
                aria-controls={`profile-tabpanel-${index}`}
                icon={tab.icon}
                iconPosition="start"
                label={tab.label}
              />
            ))}
          </Tabs>
        </Box>

        <Box
          role="tabpanel"
          id={`profile-tabpanel-${activeTab}`}
          aria-labelledby={`profile-tab-${activeTab}`}
        >
          {activeTab === 0 ? <ProfileAccountTab user={user} /> : null}
          {activeTab === 1 ? <ProfileSecurityTab user={user} /> : null}
          {activeTab === 2 ? <ProfileAgentConfigTab user={user} /> : null}
          {activeTab === 3 ? <ProfileDirectivesTab user={user} /> : null}
          {activeTab === 4 ? <CloudIntegrationsTab user={user} /> : null}
          {activeTab === 5 ? <ProfileTelegramTab user={user} /> : null}
        </Box>
      </Box>
    </Box>
  );
};

export default Profile;

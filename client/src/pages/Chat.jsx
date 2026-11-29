/**
 * @module pages/Chat
 * @description Phase 2 protected workspace placeholder for AI Chat & threaded conversations rendered cleanly via `MuiEmptyState`.
 */

import { Link, useParams } from 'react-router';
import Container from '@mui/material/Container';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import MuiButton from '../components/reusable/MuiButton.jsx';
import MuiEmptyState from '../components/reusable/MuiEmptyState.jsx';
import { ROUTES } from '../utils/constants.js';

/**
 * Protected AI Chat placeholder page supporting optional `:chatId` route parameter cleanly.
 *
 * @component Chat
 * @returns {JSX.Element} AI Chat empty state canvas.
 */
export const Chat = () => {
  const { chatId } = useParams();

  return (
    <Container
      maxWidth="md"
      sx={{
        minHeight: '100%',
        py: { xs: 3, sm: 5 },
        display: 'flex',
        alignItems: 'center',
      }}
    >
      <MuiEmptyState
        icon={<SmartToyOutlinedIcon sx={{ fontSize: 34 }} />}
        title={chatId ? `Conversation · ${chatId}` : 'Operon AI Chat'}
        description="Real-time LangGraph streaming, multimodal uploads, and speech interaction will be activated in the Chat & Agent phases."
        action={
          <MuiButton component={Link} to={ROUTES.PROFILE} variant="contained">
            Review Agent Configuration
          </MuiButton>
        }
      />
    </Container>
  );
};

export default Chat;

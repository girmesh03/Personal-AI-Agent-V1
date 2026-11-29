/**
 * @module components/reusable/ErrorBoundary
 * @description Class-based React error boundary isolating subtree failures cleanly (Protocol 29, 71).
 */

import { Component } from 'react';
import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ErrorOutlinedIcon from '@mui/icons-material/ErrorOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import MuiButton from './MuiButton.jsx';

/**
 * Reusable React component error boundary catching rendering exceptions in child subtrees.
 * @class ErrorBoundary
 * @extends {Component<{ children: import('react').ReactNode, fallback?: import('react').ReactNode }>}
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  /**
   * Transitions boundary state to fallback display upon child render failure.
   * @param {Error} error - Thrown render exception.
   * @returns {{ hasError: boolean, error: Error }} Updated boundary state.
   */
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  /**
   * Logs unexpected component subtree exceptions cleanly in development environments.
   * @param {Error} error - Thrown error.
   * @param {import('react').ErrorInfo} errorInfo - Component stack metadata.
   */
  componentDidCatch(error, errorInfo) {
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary]', error, errorInfo?.componentStack);
    }
  }

  /**
   * Resets boundary state so the user can retry mounting the affected subtree.
   */
  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <Paper
          variant="outlined"
          sx={{
            p: 3,
            textAlign: 'center',
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: (theme) => alpha(theme.palette.error.main, 0.12),
                color: 'error.main',
              }}
            >
              <ErrorOutlinedIcon fontSize="small" />
            </Box>
            <Typography variant="subtitle2" color="text.primary" sx={{ fontWeight: 700 }}>
              Section unavailable
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {this.state.error?.message || 'An unexpected rendering issue occurred.'}
            </Typography>
            <MuiButton
              variant="outlined"
              startIcon={<RefreshOutlinedIcon fontSize="small" />}
              onClick={this.handleReset}
            >
              Retry Section
            </MuiButton>
          </Stack>
        </Paper>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

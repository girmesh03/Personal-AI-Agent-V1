/**
 * @module components/common/RootHydrateFallback
 * @description Root hydration screen displayed during lazy router module loading and store rehydration.
 */

import LoadingSpinner from '../reusable/LoadingSpinner.jsx';

/**
 * Full-viewport loading fallback rendered while router modules or persisted state hydrate.
 *
 * @component RootHydrateFallback
 * @returns {JSX.Element} Full-height loading indicator.
 */
export const RootHydrateFallback = () => (
  <LoadingSpinner message="Loading Operon workspace..." height="100dvh" size="large" />
);

export default RootHydrateFallback;

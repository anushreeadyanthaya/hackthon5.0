import React from 'react';

export default function StudentDirectoryEmptyState({
  title = 'No other student profiles yet',
  description = 'Other registered students will appear here when they join the workspace.',
}) {
  return (
    <div className="empty-state-card">
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}


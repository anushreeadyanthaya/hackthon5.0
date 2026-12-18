import React from 'react';

export default function StudentDirectoryEmptyState({
  title = 'No other student profiles yet',
  description = 'TeamSync AI only shows real registered students stored in this browser. Register another student account from the login page or add a student profile directly to test matching and collaboration.',
  onAddPeerClick,
}) {
  return (
    <div className="empty-state-card">
      <h3>{title}</h3>
      <p>{description}</p>
      {onAddPeerClick && (
        <div className="empty-state-actions">
          <button type="button" className="btn btn-primary" onClick={onAddPeerClick}>
            Add Student Profile
          </button>
        </div>
      )}
    </div>
  );
}

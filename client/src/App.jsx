import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Navbar } from './components/Layout/Navbar.jsx';
import { StatsGrid } from './components/Stats/StatsGrid.jsx';
import { IncidentFilters } from './components/Incidents/IncidentFilters.jsx';
import { IncidentTable } from './components/Incidents/IncidentTable.jsx';
import { IncidentFormModal } from './components/Incidents/IncidentFormModal.jsx';
import { IncidentDetailModal } from './components/Incidents/IncidentDetailModal.jsx';
import { RunbookList } from './components/Runbooks/RunbookList.jsx';
import { RunbookFormModal } from './components/Runbooks/RunbookFormModal.jsx';
import { ConfirmDialog } from './components/Common/ConfirmDialog.jsx';
import {
  addTimelineNote,
  createIncident,
  deleteIncident,
  fetchHealth,
  fetchIncidentById,
  fetchIncidents,
  fetchIncidentStats,
  updateIncident,
} from './api/incidents.js';
import {
  createRunbook,
  deleteRunbook,
  fetchRunbooks,
  updateRunbook,
} from './api/runbooks.js';

const DEFAULT_INCIDENT_FILTERS = { q: '', status: 'ALL', severity: 'ALL' };
const DEFAULT_RUNBOOK_FILTERS = { q: '', category: 'ALL' };

export function App() {
  const [activeTab, setActiveTab] = useState('incidents');
  const [health, setHealth] = useState(null);
  const [stats, setStats] = useState(null);

  const [incidents, setIncidents] = useState([]);
  const [incidentFilters, setIncidentFilters] = useState(DEFAULT_INCIDENT_FILTERS);
  const [runbooks, setRunbooks] = useState([]);
  const [runbookFilters, setRunbookFilters] = useState(DEFAULT_RUNBOOK_FILTERS);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [incidentModalOpen, setIncidentModalOpen] = useState(false);
  const [presetRunbook, setPresetRunbook] = useState(null);
  const [selectedIncident, setSelectedIncident] = useState(null);

  const [runbookModalOpen, setRunbookModalOpen] = useState(false);
  const [editingRunbook, setEditingRunbook] = useState(null);

  const [confirmTarget, setConfirmTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [toast, setToast] = useState(null);

  function showToast(message, isError = false) {
    setToast({ message, isError });
    window.setTimeout(() => setToast(null), 3200);
  }

  const refreshData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [healthData, statsData, incidentData, runbookData] = await Promise.all([
        fetchHealth().catch(() => null),
        fetchIncidentStats(),
        fetchIncidents(incidentFilters),
        fetchRunbooks(runbookFilters),
      ]);
      setHealth(healthData);
      setStats(statsData);
      setIncidents(incidentData);
      setRunbooks(runbookData);
    } catch (err) {
      setLoadError(err.message || 'Failed to load data from server.');
    } finally {
      setLoading(false);
    }
  }, [incidentFilters, runbookFilters]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  async function handleSelectIncident(incident) {
    try {
      const full = await fetchIncidentById(incident._id);
      setSelectedIncident(full);
    } catch (err) {
      showToast(err.message || 'Unable to load incident details.', true);
    }
  }

  async function handleCreateIncident(payload) {
    setSubmitting(true);
    setModalError('');
    try {
      await createIncident(payload);
      setIncidentModalOpen(false);
      setPresetRunbook(null);
      showToast('Incident logged successfully.');
      await refreshData();
    } catch (err) {
      setModalError(err.message || 'Could not create incident.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateIncident(id, payload) {
    setSubmitting(true);
    try {
      const updated = await updateIncident(id, payload);
      setSelectedIncident(updated);
      showToast('Incident updated.');
      await refreshData();
    } catch (err) {
      showToast(err.message || 'Failed to update incident.', true);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddNote(id, payload) {
    setSubmitting(true);
    try {
      const updated = await addTimelineNote(id, payload);
      setSelectedIncident(updated);
      showToast('Timeline note posted.');
    } catch (err) {
      showToast(err.message || 'Failed to add note.', true);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveRunbook(payload) {
    setSubmitting(true);
    setModalError('');
    try {
      if (editingRunbook) {
        await updateRunbook(editingRunbook._id, payload);
        showToast('Runbook updated.');
      } else {
        await createRunbook(payload);
        showToast('Runbook created.');
      }
      setRunbookModalOpen(false);
      setEditingRunbook(null);
      await refreshData();
    } catch (err) {
      setModalError(err.message || 'Could not save runbook.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!confirmTarget) return;
    setSubmitting(true);
    try {
      if (confirmTarget.type === 'incident') {
        await deleteIncident(confirmTarget.item._id);
        if (selectedIncident?._id === confirmTarget.item._id) {
          setSelectedIncident(null);
        }
        showToast('Incident deleted.');
      } else {
        await deleteRunbook(confirmTarget.item._id);
        showToast('Runbook deleted.');
      }
      setConfirmTarget(null);
      await refreshData();
    } catch (err) {
      showToast(err.message || 'Delete failed.', true);
    } finally {
      setSubmitting(false);
    }
  }

  function openNewIncident(fromRunbook = null) {
    setModalError('');
    setPresetRunbook(fromRunbook);
    setIncidentModalOpen(true);
  }

  function openNewRunbook() {
    setModalError('');
    setEditingRunbook(null);
    setRunbookModalOpen(true);
  }

  return (
    <div>
      <Navbar activeTab={activeTab} onTabChange={setActiveTab} health={health} />

      <main className="container">
        {loadError && (
          <div className="alert-banner">
            <span>{loadError}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={refreshData}>
              Retry
            </button>
          </div>
        )}

        {activeTab === 'incidents' ? (
          <>
            <div className="page-header">
              <div>
                <h2>Active &amp; Historical Incidents</h2>
                <p>Triage production issues, track workflow state, and follow linked runbooks.</p>
              </div>
              <button type="button" className="btn btn-primary" onClick={() => openNewIncident()}>
                <Plus size={16} />
                New Incident
              </button>
            </div>

            <StatsGrid stats={stats} />

            <IncidentFilters
              filters={incidentFilters}
              onChange={setIncidentFilters}
              onReset={() => setIncidentFilters(DEFAULT_INCIDENT_FILTERS)}
            />

            {loading && !incidents.length ? (
              <div className="panel empty-state">Loading incidents...</div>
            ) : (
              <IncidentTable
                incidents={incidents}
                onSelect={handleSelectIncident}
                onDelete={(item) => setConfirmTarget({ type: 'incident', item })}
                onNewIncident={() => openNewIncident()}
              />
            )}
          </>
        ) : (
          <>
            <div className="page-header">
              <div>
                <h2>DevOps Runbook Library</h2>
                <p>Standardized remediation playbooks ready to attach during incident triage.</p>
              </div>
              <button type="button" className="btn btn-primary" onClick={openNewRunbook}>
                <Plus size={16} />
                New Runbook
              </button>
            </div>

            <RunbookList
              runbooks={runbooks}
              filters={runbookFilters}
              onFilterChange={setRunbookFilters}
              onResetFilters={() => setRunbookFilters(DEFAULT_RUNBOOK_FILTERS)}
              onNewRunbook={openNewRunbook}
              onEditRunbook={(rb) => {
                setModalError('');
                setEditingRunbook(rb);
                setRunbookModalOpen(true);
              }}
              onDeleteRunbook={(item) => setConfirmTarget({ type: 'runbook', item })}
              onCreateIncidentFromRunbook={(rb) => {
                setActiveTab('incidents');
                openNewIncident(rb);
              }}
            />
          </>
        )}
      </main>

      <IncidentFormModal
        open={incidentModalOpen}
        runbooks={runbooks}
        presetRunbook={presetRunbook}
        submitting={submitting}
        error={modalError}
        onClose={() => {
          setIncidentModalOpen(false);
          setPresetRunbook(null);
        }}
        onSubmit={handleCreateIncident}
      />

      <IncidentDetailModal
        incident={selectedIncident}
        runbooks={runbooks}
        busy={submitting}
        onClose={() => setSelectedIncident(null)}
        onUpdateIncident={handleUpdateIncident}
        onAddNote={handleAddNote}
      />

      <RunbookFormModal
        open={runbookModalOpen}
        editingRunbook={editingRunbook}
        submitting={submitting}
        error={modalError}
        onClose={() => {
          setRunbookModalOpen(false);
          setEditingRunbook(null);
        }}
        onSubmit={handleSaveRunbook}
      />

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={confirmTarget?.type === 'incident' ? 'Delete Incident?' : 'Delete Runbook?'}
        message={
          confirmTarget?.type === 'incident'
            ? `Permanently delete "${confirmTarget.item.title}"? This action cannot be undone.`
            : `Delete runbook "${confirmTarget?.item.title}"? Linked incidents will remain intact with the runbook unlinked.`
        }
        busy={submitting}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {toast && (
        <div className={`toast ${toast.isError ? 'error' : ''}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default App;

import { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarDays, Plus, Search, MapPin, Clock, Building2, Briefcase,
  ExternalLink, Edit3, Trash2, Users, Upload, X, Loader2, Sparkles
} from 'lucide-react';
import api from '../utils/api';
import Pagination from '../components/Pagination';
import './AdminEvents.css';

const EVENT_TYPES = ['Virtual Fair', 'Walk-in', 'Campus', 'Hackathon', 'Webinar', 'Workshop'];
const EVENT_MODES = ['Online', 'Offline', 'Hybrid'];
const EVENT_STATUSES = ['upcoming', 'live', 'completed', 'cancelled'];
const ITEMS_PER_PAGE = 10;

const toInputDate = (val) => {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
};

const formatBadgeFromDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
};

const EMPTY_FORM = {
  title: '',
  type: 'Virtual Fair',
  organizer: 'PreepX Hiring Network',
  description: '',
  eventDate: toInputDate(new Date()),
  dateLabel: formatBadgeFromDate(new Date()),
  time: '10:00 AM – 6:00 PM IST',
  location: 'Online · Live',
  mode: 'Online',
  companiesCount: '',
  rolesLabel: '',
  cta: 'Register free',
  tags: '',
  imageUrl: '',
  meetingOrPassUrl: '',
  isLive: false,
  status: 'upcoming',
};

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef(null);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const res = await api.get('/events');
      setEvents(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error('Error fetching admin events', error);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      if (typeFilter !== 'all' && ev.type !== typeFilter) return false;
      if (modeFilter !== 'all' && ev.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        ev.title?.toLowerCase().includes(q) ||
        ev.location?.toLowerCase().includes(q) ||
        ev.organizer?.toLowerCase().includes(q) ||
        ev.description?.toLowerCase().includes(q) ||
        (ev.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [events, search, typeFilter, modeFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, typeFilter, modeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / ITEMS_PER_PAGE));
  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const paginatedEvents = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredEvents.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredEvents, currentPage]);

  const openCreateModal = () => {
    setEditingId(null);
    setFormError('');
    setFormData({
      ...EMPTY_FORM,
      eventDate: toInputDate(new Date()),
      dateLabel: formatBadgeFromDate(new Date()),
    });
    setIsModalOpen(true);
  };

  const openEditModal = (ev) => {
    setEditingId(ev._id);
    setFormError('');
    setFormData({
      title: ev.title || '',
      type: ev.type || 'Virtual Fair',
      organizer: ev.organizer || '',
      description: ev.description || '',
      eventDate: toInputDate(ev.eventDate) || toInputDate(new Date()),
      dateLabel: ev.dateLabel || formatBadgeFromDate(ev.eventDate) || '',
      time: ev.time || '',
      location: ev.location || '',
      mode: ev.mode || 'Online',
      companiesCount: ev.companiesCount ?? '',
      rolesLabel: ev.rolesLabel ?? '',
      cta: ev.cta || 'Register free',
      tags: Array.isArray(ev.tags) ? ev.tags.join(', ') : '',
      imageUrl: ev.imageUrl || '',
      meetingOrPassUrl: ev.meetingOrPassUrl || '',
      isLive: Boolean(ev.isLive),
      status: ev.status || 'upcoming',
    });
    setIsModalOpen(true);
  };

  const handleDateChange = (dateStr) => {
    const computedLabel = formatBadgeFromDate(dateStr);
    setFormData((prev) => ({
      ...prev,
      eventDate: dateStr,
      dateLabel: computedLabel || prev.dateLabel,
    }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    setFormError('');
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.post('/events/upload-image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.imageUrl) {
        setFormData((prev) => ({ ...prev, imageUrl: res.data.imageUrl }));
      }
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to upload event image');
    } finally {
      setUploadingImg(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.title.trim()) {
      setFormError('Event title is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...formData,
        companiesCount: formData.companiesCount === '' ? 0 : Number(formData.companiesCount),
        tags: formData.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };

      if (editingId) {
        await api.put(`/events/${editingId}`, payload);
      } else {
        await api.post('/events', payload);
      }

      setIsModalOpen(false);
      await fetchEvents();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save event.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;
    try {
      await api.delete(`/events/${id}`);
      await fetchEvents();
    } catch (err) {
      console.error('Error deleting event', err);
      alert(err.response?.data?.message || 'Failed to delete event.');
    }
  };

  return (
    <div className="admin-events-container">
      <div className="admin-events-header">
        <div className="admin-events-title-wrap">
          <h2 className="gradient-text">Hiring Events &amp; Hackathons</h2>
          <p>Create and manage all events, drives, hackathons, banners, locations, times, and external registration links.</p>
        </div>
        <button className="btn-primary" onClick={openCreateModal} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Plus size={18} /> Add Event
        </button>
      </div>

      <div className="glass-panel admin-events-toolbar">
        <div className="admin-events-filters">
          <div className="admin-events-search" style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input
              className="input-field"
              style={{ paddingLeft: 36 }}
              placeholder="Search title, city, organizer, tags..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="input-field admin-events-select"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">All Types</option>
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <select
            className="input-field admin-events-select"
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
          >
            <option value="all">All Modes</option>
            {EVENT_MODES.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        <div className="admin-events-stats">
          <span>Total: {events.length}</span>
          <span>Live: {events.filter((e) => e.isLive).length}</span>
          <span>Showing: {filteredEvents.length}</span>
        </div>
      </div>

      {loading ? (
        <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
          Loading events...
        </div>
      ) : paginatedEvents.length === 0 ? (
        <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
          No events found. Click &ldquo;+ Add Event&rdquo; to publish your first event or hackathon.
        </div>
      ) : (
        <>
          <div className="admin-events-grid">
            {paginatedEvents.map((ev) => (
              <div key={ev._id} className="glass-panel admin-event-card">
                {ev.imageUrl && (
                  <img src={ev.imageUrl} alt={ev.title} className="admin-event-cover" />
                )}

                <div className="admin-event-body">
                  <div className="admin-event-top">
                    <div className="admin-event-date-pill">
                      <strong>{ev.dateLabel}</strong>
                      <span>{ev.type}</span>
                    </div>
                    <div className="admin-event-badges">
                      {ev.isLive && (
                        <span className="admin-badge live">
                          <Sparkles size={12} /> Live
                        </span>
                      )}
                      <span className="admin-badge">{ev.mode || 'Online'}</span>
                      <span className="admin-badge">{ev.status || 'upcoming'}</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="admin-event-title">{ev.title}</h3>
                    {ev.organizer && <p className="admin-event-org">{ev.organizer}</p>}
                  </div>

                  {ev.description && <p className="admin-event-desc">{ev.description}</p>}

                  <div className="admin-event-meta">
                    <span><MapPin size={14} /> {ev.location || 'TBA'}</span>
                    <span><Clock size={14} /> {ev.time || 'TBA'}</span>
                    {(ev.companiesCount > 0 || ev.rolesLabel) && (
                      <span>
                        <Building2 size={14} /> {ev.companiesCount || 0} companies
                        {ev.rolesLabel ? (
                          <>
                            {' · '}
                            <Briefcase size={14} style={{ marginLeft: 2 }} /> {ev.rolesLabel} roles
                          </>
                        ) : null}
                      </span>
                    )}
                    <span><Users size={14} /> {ev.registrationsCount || 0} registered</span>
                    {ev.meetingOrPassUrl && (
                      <span style={{ color: 'var(--primary)', wordBreak: 'break-all' }}>
                        <ExternalLink size={14} /> {ev.meetingOrPassUrl}
                      </span>
                    )}
                  </div>

                  {Array.isArray(ev.tags) && ev.tags.length > 0 && (
                    <div className="admin-event-tags">
                      {ev.tags.map((tag) => (
                        <span key={tag} className="admin-event-tag">{tag}</span>
                      ))}
                    </div>
                  )}

                  <div className="admin-event-actions">
                    <button type="button" className="btn-secondary" onClick={() => openEditModal(ev)}>
                      <Edit3 size={14} /> Edit
                    </button>
                    {ev.meetingOrPassUrl && (
                      <a
                        href={ev.meetingOrPassUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-primary"
                      >
                        <ExternalLink size={14} /> Visit Link
                      </a>
                    )}
                    <button type="button" className="btn-danger" onClick={() => handleDelete(ev._id)}>
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            currentPage={currentPage}
            totalItems={filteredEvents.length}
            itemsPerPage={ITEMS_PER_PAGE}
            onPageChange={(page) => {
              setCurrentPage(page);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </>
      )}

      {isModalOpen && createPortal(
        <div
          className="modal-overlay animate-fade-in"
          onClick={(e) => {
            if (e.target.className?.includes('modal-overlay')) setIsModalOpen(false);
          }}
        >
          <div className="modal-content" style={{ maxWidth: '680px', maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              style={{ position: 'absolute', top: '20px', right: '20px', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
              aria-label="Close modal"
            >
              <X size={22} />
            </button>

            <h2 className="gradient-text" style={{ marginBottom: '1.25rem', fontSize: '1.45rem' }}>
              {editingId ? 'Edit Event / Hackathon' : 'Add New Event / Hackathon'}
            </h2>

            {formError && (
              <div style={{ marginBottom: 14, padding: '10px 12px', borderRadius: 8, background: 'rgba(239,68,68,0.12)', color: '#ef4444', fontSize: '0.88rem' }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="admin-event-form-grid">
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>Event Title *</label>
                  <input
                    className="input-field"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g. Pan-India Tech Hiring Fair 2026"
                  />
                </div>
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>Organizer</label>
                  <input
                    className="input-field"
                    value={formData.organizer}
                    onChange={(e) => setFormData({ ...formData, organizer: e.target.value })}
                    placeholder="e.g. PreepX Hiring Network"
                  />
                </div>
              </div>

              <div className="admin-event-form-grid">
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>Category / Type</label>
                  <select
                    className="input-field"
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  >
                    {EVENT_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>Mode</label>
                  <select
                    className="input-field"
                    value={formData.mode}
                    onChange={(e) => setFormData({ ...formData, mode: e.target.value })}
                  >
                    {EVENT_MODES.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="admin-event-form-grid">
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>Event Date</label>
                  <input
                    type="date"
                    className="input-field"
                    value={formData.eventDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>Date Badge Label</label>
                  <input
                    className="input-field"
                    value={formData.dateLabel}
                    onChange={(e) => setFormData({ ...formData, dateLabel: e.target.value })}
                    placeholder="e.g. 28 Aug"
                  />
                </div>
              </div>

              <div className="admin-event-form-grid">
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>Time</label>
                  <input
                    className="input-field"
                    value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                    placeholder="e.g. 10:00 AM – 6:00 PM IST"
                  />
                </div>
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>Location</label>
                  <input
                    className="input-field"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g. Bengaluru · Whitefield or Online · Live"
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Event / Hackathon Registration Link *
                </label>
                <input
                  type="url"
                  className="input-field"
                  value={formData.meetingOrPassUrl}
                  onChange={(e) => setFormData({ ...formData, meetingOrPassUrl: e.target.value })}
                  placeholder="https://unstop.com/... or https://lu.ma/..."
                />
              </div>

              <div className="form-group" style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Event Banner Image (Upload or Paste URL)
                </label>
                <div className="admin-event-image-upload-row">
                  <input
                    className="input-field"
                    style={{ flex: 1, minWidth: 200 }}
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder="https://... image URL or click Upload"
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleImageUpload}
                  />
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={uploadingImg}
                    onClick={() => fileInputRef.current?.click()}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}
                  >
                    {uploadingImg ? <Loader2 size={15} className="spin" /> : <Upload size={15} />}
                    {uploadingImg ? 'Uploading...' : 'Upload Image'}
                  </button>
                </div>

                {formData.imageUrl && (
                  <div className="admin-event-image-preview">
                    <img src={formData.imageUrl} alt="Event preview" />
                    <button
                      type="button"
                      className="admin-event-remove-img"
                      onClick={() => setFormData((prev) => ({ ...prev, imageUrl: '' }))}
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="admin-event-form-grid">
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>Companies Count</label>
                  <input
                    type="number"
                    min="0"
                    className="input-field"
                    value={formData.companiesCount}
                    onChange={(e) => setFormData({ ...formData, companiesCount: e.target.value })}
                    placeholder="e.g. 48"
                  />
                </div>
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>Roles / Openings Label</label>
                  <input
                    className="input-field"
                    value={formData.rolesLabel}
                    onChange={(e) => setFormData({ ...formData, rolesLabel: e.target.value })}
                    placeholder="e.g. 2,400+ or 180+"
                  />
                </div>
              </div>

              <div className="admin-event-form-grid">
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>Button Label (CTA)</label>
                  <input
                    className="input-field"
                    value={formData.cta}
                    onChange={(e) => setFormData({ ...formData, cta: e.target.value })}
                    placeholder="e.g. Register free, Get pass, Apply now"
                  />
                </div>
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>Status</label>
                  <select
                    className="input-field"
                    value={formData.status}
                    onChange={(e) => setFormData({
                      ...formData,
                      status: e.target.value,
                      isLive: e.target.value === 'live' ? true : formData.isLive,
                    })}
                  >
                    {EVENT_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>Tags (comma separated)</label>
                <input
                  className="input-field"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  placeholder="Full Stack, React, Node.js, Freshers"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>Description</label>
                <textarea
                  rows="3"
                  className="input-field"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe the hiring event, hackathon tracks, eligibility..."
                  style={{ resize: 'vertical' }}
                />
              </div>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginBottom: 18, fontWeight: 600, color: 'var(--text-primary)' }}>
                <input
                  type="checkbox"
                  checked={formData.isLive}
                  onChange={(e) => setFormData({ ...formData, isLive: e.target.checked })}
                />
                Mark as Live Event
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Update Event' : 'Publish Event'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import ErrorMessage from '../../components/ErrorMessage'
import Loading from '../../components/Loading'
import Navbar from '../../components/Navbar'
import { getErrorMessage } from '../../api/apiError'
import { settingApi, type LibrarySetting } from '../../api/settingApi'

export default function SettingPage() {
  const [settings, setSettings] = useState<LibrarySetting[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState<string | null>(null)
  const load = async () => {
    setLoading(true)
    try { setError(''); setSettings(await settingApi.list()) }
    catch (loadError) { setError(getErrorMessage(loadError)) }
    finally { setLoading(false) }
  }
  useEffect(() => {
    let active = true
    settingApi.list()
      .then((data) => { if (active) setSettings(data) })
      .catch((loadError: unknown) => { if (active) setError(getErrorMessage(loadError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])
  const update = async (event: FormEvent, setting: LibrarySetting, value: string) => {
    event.preventDefault()
    setSavingKey(setting.key)
    setError('')
    try { await settingApi.update(setting.key, { value, valueType: setting.valueType }); setNotice(`${setting.key} updated.`); await load() }
    catch (updateError) { setError(getErrorMessage(updateError)) }
    finally { setSavingKey(null) }
  }
  return <Navbar><div className="page"><div className="page-head"><div><h1>Library Settings</h1><p>Configure loan limits, due dates and fine rates.</p></div></div>
    {notice && <p className="notice" role="status">{notice}</p>}{error && <ErrorMessage message={error} onRetry={() => void load()} />}
    <section className="card table-wrap">{loading ? <Loading label="Loading settings..." /> : <table><thead><tr><th>Setting</th><th>Description</th><th>Value</th><th></th></tr></thead><tbody>
      {settings.map((setting) => <SettingRow key={setting.key} setting={setting} saving={savingKey === setting.key} onSave={update} />)}
    </tbody></table>}{!loading && settings.length === 0 && !error && <div className="empty">No settings configured.</div>}</section>
  </div></Navbar>
}

function SettingRow({ setting, saving, onSave }: { setting: LibrarySetting; saving: boolean; onSave: (event: FormEvent, setting: LibrarySetting, value: string) => void }) {
  const [edit, setEdit] = useState({ source: setting.value, value: setting.value })
  const value = edit.source === setting.value ? edit.value : setting.value
  return <tr><td>{setting.key}</td><td>{setting.description || '-'}</td><td><input type={setting.valueType === 'NUMBER' ? 'number' : 'text'} value={value} disabled={saving} onChange={(event) => setEdit({ source: setting.value, value: event.target.value })} /></td><td><form onSubmit={(event) => onSave(event, setting, value)}><button className="btn small" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></form></td></tr>
}

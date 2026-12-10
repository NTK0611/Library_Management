import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Navbar from '../../components/Navbar'
import { settingApi, type LibrarySetting } from '../../api/settingApi'

export default function SettingPage() {
  const [settings, setSettings] = useState<LibrarySetting[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const load = async () => {
    try { setError(''); setSettings(await settingApi.list()) }
    catch { setError('Unable to load settings. The settings API may not be enabled on this server.') }
  }
  useEffect(() => {
    let active = true
    settingApi.list()
      .then((data) => { if (active) setSettings(data) })
      .catch(() => { if (active) setError('Unable to load settings. The settings API may not be enabled on this server.') })
    return () => { active = false }
  }, [])
  const update = async (event: FormEvent, setting: LibrarySetting, value: string) => {
    event.preventDefault()
    try { await settingApi.update(setting.key, { value, valueType: setting.valueType }); setNotice(`${setting.key} updated.`); await load() }
    catch { setError(`Unable to update ${setting.key}.`) }
  }
  return <Navbar><div className="page"><div className="page-head"><div><h1>Library Settings</h1><p>Configure loan limits, due dates and fine rates.</p></div></div>
    {notice && <p className="notice">{notice}</p>}{error && <p className="error">{error}</p>}
    <section className="card table-wrap"><table><thead><tr><th>Setting</th><th>Description</th><th>Value</th><th></th></tr></thead><tbody>
      {settings.map((setting) => <SettingRow key={setting.key} setting={setting} onSave={update} />)}
    </tbody></table>{settings.length === 0 && !error && <div className="empty">No settings configured.</div>}</section>
  </div></Navbar>
}

function SettingRow({ setting, onSave }: { setting: LibrarySetting; onSave: (event: FormEvent, setting: LibrarySetting, value: string) => void }) {
  const [edit, setEdit] = useState({ source: setting.value, value: setting.value })
  const value = edit.source === setting.value ? edit.value : setting.value
  return <tr><td>{setting.key}</td><td>{setting.description || '-'}</td><td><input type={setting.valueType === 'NUMBER' ? 'number' : 'text'} value={value} onChange={(event) => setEdit({ source: setting.value, value: event.target.value })} /></td><td><form onSubmit={(event) => onSave(event, setting, value)}><button className="btn small" type="submit">Save</button></form></td></tr>
}

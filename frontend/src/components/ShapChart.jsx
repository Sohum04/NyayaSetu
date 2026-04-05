import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from 'recharts'

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const d = payload[0]
  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-100 px-3 py-2 text-xs">
      <p className="font-bold text-gray-700 mb-0.5">{d.payload.name}</p>
      <p className={d.value >= 0 ? 'text-amber-600' : 'text-red-500'}>
        Impact: <strong>{d.value > 0 ? '+' : ''}{d.value.toFixed(4)}</strong>
      </p>
      <p className="text-gray-400 text-[10px] mt-0.5">
        {d.value >= 0 ? 'Pushes towards predicted outcome' : 'Pushes against predicted outcome'}
      </p>
    </div>
  )
}

export default function ShapChart({ factors }) {
  const data = factors.map((f) => ({
    name: f.feature || f.name,
    value: f.importance || f.value,
  }))

  return (
    <ResponsiveContainer width="100%" height={Math.max(200, data.length * 40)}>
      <BarChart data={data} layout="vertical" margin={{ left: 60, right: 20, top: 5, bottom: 5 }}>
        <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="#f3f4f6" />
        <XAxis
          type="number"
          tick={{ fontSize: 10, fill: '#9ca3af', fontWeight: 500 }}
          axisLine={{ stroke: '#e5e7eb' }}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="name"
          tick={{ fontSize: 10, fill: '#374151', fontWeight: 600 }}
          width={55}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f9fafb' }} />
        <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={18}>
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.value >= 0 ? '#d97706' : '#ef4444'} opacity={0.85} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

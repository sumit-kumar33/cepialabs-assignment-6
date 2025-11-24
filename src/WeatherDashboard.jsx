import React, { useEffect, useRef, useState } from 'react'

const API_KEY = import.meta.env.VITE_WEATHER_API || import.meta.env.WEATHER_API || ''

function WeatherDashboard({ defaultCity = 'Mumbai' }) {
  const [city, setCity] = useState(defaultCity)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const intervalRef = useRef(null)
  const abortRef = useRef(null)
  const originalTitleRef = useRef(document.title)

  useEffect(() => {
    // fetch immediately on mount
    fetchWeather()

    // set up auto refresh every 5 minutes
    intervalRef.current = setInterval(() => {
      fetchWeather()
    }, 300000)

    return () => {
      // cleanup interval and any inflight fetch
      if (intervalRef.current) clearInterval(intervalRef.current)
      if (abortRef.current) abortRef.current.abort()
      // restore original title
      document.title = originalTitleRef.current
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city])

  useEffect(() => {
    // update document title when temperature changes
    // WeatherAPI response uses `current.temp_c` and `location.name`
    if (data && data.current && typeof data.current.temp_c === 'number') {
      document.title = `${Math.round(data.current.temp_c)}°C — ${data.location?.name ?? ''}`
    }
  }, [data])

  async function fetchWeather() {
    if (!API_KEY) {
      setError('Weather API key not set. Please set `VITE_WEATHER_API` or `WEATHER_API` in your environment.')
      setData(null)
      return
    }

    setLoading(true)
    setError(null)

    if (abortRef.current) abortRef.current.abort()
    abortRef.current = new AbortController()

    try {
      // WeatherAPI (weatherapi.com) current weather endpoint
      const url = `https://api.weatherapi.com/v1/current.json?key=${API_KEY}&q=${encodeURIComponent(
        city,
      )}&aqi=no`
      const res = await fetch(url, { signal: abortRef.current.signal })
      const json = await res.json()
      // WeatherAPI returns { error: { message } } on failure
      if (res.status !== 200 || json.error) {
        const message = json?.error?.message || `HTTP ${res.status}`
        throw new Error(message)
      }
      setData(json)
    } catch (err) {
      if (err.name === 'AbortError') return
      setError(err.message || 'Failed to fetch weather')
      setData(null)
    } finally {
      setLoading(false)
    }
  }

  function handleRefresh() {
    fetchWeather()
  }

  function handleCitySubmit(e) {
    e.preventDefault()
    const form = e.target
    const val = form.city?.value?.trim()
    if (val) setCity(val)
  }

  return (
    <div className="weather-card">
      <form className="city-form" onSubmit={handleCitySubmit}>
        <input name="city" defaultValue={city} placeholder="Enter city" />
        <button type="submit">Go</button>
      </form>

      <div className="controls">
        <button onClick={handleRefresh} disabled={loading} className="refresh-btn">
          Refresh
        </button>
      </div>

      {loading && (
        <div className="spinner" role="status" aria-label="Loading">
          <div></div>
        </div>
      )}

      {error && <div className="error">Error: {error}</div>}

      {data && !error && (
        <div className="weather-main">
              <div className="title">
                <h2>{data.location?.name}</h2>
                <p className="desc">{data.current?.condition?.text}</p>
              </div>
              <div className="main-row">
                <div className="temp">
                  {Math.round(data.current.temp_c)}°C
                </div>
                {data.current?.condition?.icon && (
                  <img
                    src={data.current.condition.icon.startsWith('//') ? 'https:' + data.current.condition.icon : data.current.condition.icon}
                    alt={data.current.condition.text}
                    className="weather-icon"
                  />
                )}
              </div>

              <div className="extras">
                <div>Humidity: {data.current?.humidity}%</div>
                <div>Wind: {data.current?.wind_kph ?? '-'} kph</div>
              </div>
        </div>
      )}
    </div>
  )
}

export default WeatherDashboard

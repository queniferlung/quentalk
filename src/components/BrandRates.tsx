/** Brand rates: three tiers side by side (highest first), one row per question a brand asks. */
const REACH = [
  { value: '10,487', label: 'followers' },
  { value: '1,267,765', label: 'views, last 28 days' },
  { value: '16,572', label: 'median Reel views' },
  { value: '48,072', label: 'average Reel views' },
  { value: '95%', label: 'of views from non-followers' },
  { value: '208,141', label: 'interactions, last 28 days' },
  { value: '83%', label: 'aged 18–34' },
  { value: '40%', label: 'in the US and Canada' },
]

export default function BrandRates() {
  return (
    <table className="rates">
      <thead>
        <tr>
          <td />
          <th scope="col">Brand partnership</th>
          <th scope="col">Trial Reel</th>
          <th scope="col">UGC</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Rate</th>
          <td className="rates-price">
            $700<span> / Reel</span>
            <small>+ view bonus</small>
          </td>
          <td className="rates-price">
            $450<span> / Reel</span>
          </td>
          <td className="rates-price">
            $150–$250<span> / video</span>
          </td>
        </tr>
        <tr>
          <th scope="row">Posted on</th>
          <td>@queniferlung</td>
          <td>@queniferlung, as a trial Reel</td>
          <td>Not posted on my feed</td>
        </tr>
        <tr>
          <th scope="row">You get</th>
          <td>A Reel to my audience</td>
          <td>A Reel shown to non-followers first</td>
          <td>A finished vertical video for your own ads and organic</td>
        </tr>
        <tr>
          <th scope="row">Reach</th>
          <td>
            <dl className="rates-reach">
              {REACH.map((r) => (
                <div key={r.label}>
                  <dt>{r.value}</dt>
                  <dd>{r.label}</dd>
                </div>
              ))}
            </dl>
          </td>
          <td className="rates-muted">Reaches new viewers, where 95% of my views already come from</td>
          <td className="rates-muted">Priced on the video, not on my audience</td>
        </tr>
      </tbody>
    </table>
  )
}

/** Brand rates: three tiers side by side (highest first), one row per question a brand asks. */
const REACH = [
  { value: '10,487', label: 'followers' },
  { value: '1,267,765', label: 'views, last 28 days' },
  { value: '48,072', label: 'average Reel views' },
  { value: '208,141', label: 'interactions, last 28 days' },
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
            <small>+ view bonus</small>
          </td>
          <td className="rates-price">
            $150–$250<span> / video</span>
          </td>
        </tr>
        <tr>
          <th scope="row">Posted on</th>
          <td>@queniferlung, as a collab post</td>
          <td>@queniferlung, as a trial Reel, pushed to my feed after 72 hours with you added as a collaborator</td>
          <td>Not posted on my feed</td>
        </tr>
        <tr>
          <th scope="row">You get</th>
          <td>A Reel to my audience</td>
          <td>A Reel shown to non-followers first, then my audience</td>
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
          <td>
            <dl className="rates-reach">
              <div>
                <dt>95%</dt>
                <dd>of views from non-followers</dd>
              </div>
            </dl>
          </td>
          <td className="rates-muted">Priced on the video, not on my audience</td>
        </tr>
      </tbody>
    </table>
  )
}

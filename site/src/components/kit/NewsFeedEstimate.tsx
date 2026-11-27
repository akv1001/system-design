import { useState } from 'react';
import { DOC_DEFAULTS, estimateFeed, type FeedInputs } from '../../lib/estimates.ts';
import { Slider, StatTile, formatBytes, formatCount } from './Calculator';
import { ResetIcon } from './icons';
import './kit.css';

/**
 * Deep dive 1's estimate, live. Defaults are the worked example's assumptions;
 * the formulas are the ones in its table.
 */
export default function NewsFeedEstimate() {
  const [inputs, setInputs] = useState<FeedInputs>(DOC_DEFAULTS);
  const set = (key: keyof FeedInputs) => (value: number) => setInputs({ ...inputs, [key]: value });
  const e = estimateFeed(inputs);
  const ratio = e.loadsPerPost >= 10 ? Math.round(e.loadsPerPost).toString() : e.loadsPerPost.toFixed(1);
  const atDefaults = (Object.keys(DOC_DEFAULTS) as (keyof FeedInputs)[]).every((k) => inputs[k] === DOC_DEFAULTS[k]);

  return (
    <section className="kit-calc card" aria-label="Estimate calculator">
      <div className="kit-calc-head">
        <span className="eyebrow">Try other numbers</span>
        <button
          type="button"
          className="btn"
          onClick={() => setInputs(DOC_DEFAULTS)}
          disabled={atDefaults}
        >
          <ResetIcon /> Reset to the example's numbers
        </button>
      </div>

      <div className="kit-calc-grid">
        <div className="kit-calc-inputs">
          <Slider label="Daily users" value={inputs.dailyUsers} min={1e8} max={3e9} scale="log" format={formatCount} onChange={set('dailyUsers')} />
          <Slider label="Posts per user per day" value={inputs.postsPerUserPerDay} min={0.1} max={5} step={0.1} format={(v) => v.toFixed(1)} onChange={set('postsPerUserPerDay')} />
          <Slider label="Feed loads per user per day" value={inputs.loadsPerUserPerDay} min={1} max={50} format={(v) => v.toString()} onChange={set('loadsPerUserPerDay')} />
          <Slider label="Average followers" value={inputs.avgFollowers} min={10} max={2000} scale="log" format={formatCount} onChange={set('avgFollowers')} />
          <Slider label="Post IDs kept per feed list" value={inputs.listLength} min={100} max={2000} step={100} format={formatCount} onChange={set('listLength')} />
          <p className="kit-calc-fixed">Fixed: 8 bytes per post ID, 100 GB of memory per cache server.</p>
        </div>

        <div className="kit-calc-outputs">
          <div className="kit-hero">
            <span className="kit-tile-label">Feed loads for each new post</span>
            <span className="kit-hero-value">{ratio} to 1</span>
          </div>
          <div className="kit-tiles">
            <StatTile label="New posts" value={`${formatCount(e.postsPerSecond)} / s`} detail={`${formatCount(e.postsPerDay)} a day`} />
            <StatTile label="Feed loads" value={`${formatCount(e.loadsPerSecond)} / s`} detail={`${formatCount(e.loadsPerDay)} a day`} />
            <StatTile label="Copies written" value={`${formatCount(e.copiesPerSecond)} / s`} detail={`${formatCount(e.copiesPerDay)} a day`} />
            <StatTile label="Cache memory" value={formatBytes(e.cacheBytes)} detail={`${formatCount(Math.ceil(e.cacheServers))} servers, before replication`} />
          </div>
        </div>
      </div>

      <p className="kit-calc-tradeoff" aria-live="polite">
        {e.loadsPerPost > 1 ? (
          <>
            “I accept more writes and <strong>{formatBytes(e.cacheBytes)}</strong> of memory to make each feed load one lookup,
            because reads are <strong>{ratio} times</strong> more common than posts.”
          </>
        ) : (
          <>With these inputs, reads are not more common than posts, so the reason given for this trade-off does not apply.</>
        )}
      </p>
      <p className="kit-calc-note">
        These are exact results. The table above rounds the defaults for speaking: about 6,000, 115,000 and 1.2 million a second.
      </p>
    </section>
  );
}

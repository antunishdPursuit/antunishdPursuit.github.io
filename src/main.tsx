import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './theme.css';
import { KnowledgeMap } from './KnowledgeMap';
import { CourseArt } from './CourseArt';
import r from './courses/r.json';
import sql from './courses/sql.json';
import film from './courses/film.json';
import './demo.css';

const courses = [
  {id:'r', source:'Harvard CS50', name:'Programming with R', detail:'From representing data to packaging programs', data:r},
  {id:'sql', source:'Harvard CS50', name:'Databases with SQL', detail:'From querying a table to scaling a database', data:sql},
  {id:'film', source:'MIT OCW 21L.011', name:'The Film Experience', detail:'From silent cinema and Keaton to Kurosawa and genre art', data:film},
] as const;

function App() {
  const [hash, setHash] = useState(location.hash);
  const [reset, setReset] = useState(0);
  const course = courses.find(c => '#'+c.id === hash);
  useEffect(() => {
    const navigate = () => setHash(location.hash);
    window.addEventListener('hashchange',navigate);
    return () => window.removeEventListener('hashchange',navigate);
  },[]);
  useEffect(() => {
    document.title = course ? course.name+' · Course Knowledge Map' : 'Course Knowledge Map';
    document.querySelector('h1')?.focus({preventScroll:true});
    window.scrollTo(0,0);
  },[course]);
  return <main className="demo-shell" data-sample="true">
    <header>
      <div className="brand"><img alt="" src="./favicon.svg"/>Course Knowledge Map</div>
      {course && <a className="btn ghost" href="#samples">All samples</a>}
    </header>
    {course ? <>
      <h1 className="title" tabIndex={-1}>{course.data.title}</h1>
      <div className="demo-note">
        <p><strong>Interactive demo.</strong> Choose a line and light it up to reveal a sample explanation. Use View evidence to compare the readings.</p>
        <button className="btn ghost" onClick={()=>setReset(n=>n+1)}>Reset demo</button>
      </div>
      <div className="course-graph">
        <KnowledgeMap key={course.id+reset} nodes={course.data.nodes} graph={course.data.graph}
          materials={new Set(course.data.materialStops)}/>
      </div>
    </> : <>
      <section className="demo-lead">
        <div>
          <p className="eyebrow">Interactive demo</p>
          <h1 className="title" tabIndex={-1}>See how ideas <em>connect.</em></h1>
          <p>Follow a course week by week. Choose a connection to see the explanation that lights it up and the passages behind it.</p>
          <div className="start-actions"><a className="btn sel" href="#film">Show me a connection</a></div>
        </div>
        <img className="book-art" src="./atlas.webp" alt="" width="1536" height="1024"/>
      </section>
      <section className="examples-x" aria-label="Sample courses">
        <div className="ex-heading"><h2>Explore a sample course</h2><span>7–13 teaching weeks</span></div>
        <div className="example-list">{courses.map(c=>
          <button type="button" key={c.id} onClick={()=>location.hash=c.id}>
            <CourseArt kind={c.id}/>
            <span className="eyebrow">{c.source} · {c.data.nodes.filter(n=>!n.milestone).length} weeks · {c.data.graph.length} links</span>
            <strong>{c.name}</strong><span>{c.detail}</span><span className="sample-link">Open sample</span>
          </button>)}</div>
      </section>
    </>}
    <footer>
      <p>Sample explanations illustrate how a connection lights up. This demo doesn’t grade answers or save progress.</p>
      <p className="x-credit">Excerpts and maps adapted from Harvard CS50 (<a href="https://cs50.harvard.edu/r/">R</a>, <a href="https://cs50.harvard.edu/sql/">SQL</a>) and David Thorburn’s <a href="https://ocw.mit.edu/courses/21l-011-the-film-experience-fall-2013/">MIT OpenCourseWare 21L.011 The Film Experience</a> · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a></p>
    </footer>
  </main>;
}

createRoot(document.getElementById('root')!).render(<App/>);

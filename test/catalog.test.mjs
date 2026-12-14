import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const [id,weeks,count] of [['film',13,26],['sql',7,37],['r',7,14]]) {
  test(id+' covers every teaching week with cited, unlit connections',()=>{
    const course = JSON.parse(readFileSync('src/courses/'+id+'.json','utf8'));
    const stops = course.nodes.filter(n=>!n.milestone).map(n=>n.id);
    assert.equal(stops.length,weeks);
    assert.equal(course.graph.length,count);
    assert.deepEqual(new Set(course.graph.map(l=>l.stop)),new Set(stops));
    assert.equal(new Set(course.graph.map(l=>l.material+l.edge.id)).size,count);
    for (const {edge,material,status,stop} of course.graph) {
      assert.equal(status,'Ready');
      assert.equal(course.materialStops[Number(material.slice(1))],stop);
      assert.ok(edge.claim.trim() && edge.question.trim() && edge.from.label && edge.to.label);
      for (const source of [edge,edge.origin].filter(Boolean)) {
        assert.ok(source.evidence.length);
        for (const passage of source.evidence) assert.ok(passage.quote.trim() && passage.locator.trim());
      }
      if (edge.origin) {
        assert.ok(stops.includes(edge.origin.stopId));
        assert.ok(stops.indexOf(edge.origin.stopId)<stops.indexOf(stop));
        assert.equal(course.materialStops[edge.origin.index], edge.origin.stopId);
        assert.ok([edge.from.id,edge.to.id].includes(edge.origin.concept.id));
      }
    }
  });
}

require('jest');
import * as React from 'react';
import { shallow } from 'enzyme';

import VetsPage, { vetsUrl } from '../../../../src/components/vets/VetsPage';

fetch = require('../../../__tests__/fetch-mock');
const fetchMock: any = fetch;

const RADIOLOGY = { id: 1, name: 'radiology' };
const SURGERY = { id: 2, name: 'surgery' };
const DENTISTRY = { id: 3, name: 'dentistry' };

const CARTER = { id: 1, firstName: 'James', lastName: 'Carter', specialties: [] };
const LEARY = { id: 2, firstName: 'Helen', lastName: 'Leary', specialties: [RADIOLOGY] };
const DOUGLAS = { id: 3, firstName: 'Linda', lastName: 'Douglas', specialties: [SURGERY] };

// Answers like the backend: /api/specialties, /api/vets and /api/vets?specialty=<name>
const backend = (requestUrl: string) => {
  let body: any;
  if (requestUrl.indexOf('api/specialties') !== -1) {
    body = [RADIOLOGY, SURGERY, DENTISTRY];
  } else {
    const match = /\?specialty=(.*)$/.exec(requestUrl);
    const all = [CARTER, LEARY, DOUGLAS];
    body = match ?
      all.filter(vet => vet.specialties.some(s => s.name === decodeURIComponent(match[1]).toLowerCase())) :
      all;
  }
  return Promise.resolve(new fetchMock.Response(JSON.stringify(body), { status: 200 }));
};

const vetNames = wrapper => wrapper.find('tbody tr').map(row => row.find('td').first().text());

const renderPage = () => {
  const wrapper = shallow(<VetsPage />);
  return (wrapper.instance() as any).componentDidMount()
    // let the specialties request settle as well
    .then(() => new Promise(resolve => setTimeout(resolve)))
    .then(() => wrapper.update());
};

const selectSpecialty = (wrapper, value: string) => {
  const select = wrapper.find('select#specialty-filter');
  return select.props().onChange({ target: { value } }).then(() => wrapper.update());
};

describe('VetsPage', () => {
  beforeEach(() => {
    fetchMock.mockClear();
    fetchMock.mockImplementation(backend);
  });

  describe('vetsUrl', () => {
    it('requests all vets for "All"', () => {
      expect(vetsUrl('')).toBe('http://localhost:9966/petclinic/api/vets');
    });

    it('passes the specialty as encoded query parameter', () => {
      expect(vetsUrl('radiology')).toBe('http://localhost:9966/petclinic/api/vets?specialty=radiology');
      expect(vetsUrl('a&b c')).toBe('http://localhost:9966/petclinic/api/vets?specialty=a%26b%20c');
    });
  });

  it('shows a "Specialty" dropdown with "All" and the specialties from /api/specialties', () => {
    return renderPage().then(wrapper => {
      expect(wrapper.find('label[htmlFor="specialty-filter"]').text()).toBe('Specialty');
      const options = wrapper.find('select#specialty-filter option');
      expect(options.map(o => o.text())).toEqual(['All', 'radiology', 'surgery', 'dentistry']);
      expect(wrapper.find('select#specialty-filter').props().value).toBe('');
      expect(vetNames(wrapper)).toEqual(['James Carter', 'Helen Leary', 'Linda Douglas']);
    });
  });

  it('shows only the vets of the chosen specialty, and everyone again for "All"', () => {
    return renderPage()
      .then(wrapper => selectSpecialty(wrapper, 'radiology'))
      .then(wrapper => {
        expect(fetchMock.mock.calls.map(call => call[0])).toContain('http://localhost:9966/petclinic/api/vets?specialty=radiology');
        expect(vetNames(wrapper)).toEqual(['Helen Leary']);
        return selectSpecialty(wrapper, '');
      })
      .then(wrapper => {
        expect(vetNames(wrapper)).toEqual(['James Carter', 'Helen Leary', 'Linda Douglas']);
        expect(wrapper.find('.no-vets').length).toBe(0);
      });
  });

  it('replaces the table with a message when no vet has the specialty', () => {
    return renderPage()
      .then(wrapper => selectSpecialty(wrapper, 'dentistry'))
      .then(wrapper => {
        expect(wrapper.find('table').length).toBe(0);
        expect(wrapper.find('.no-vets').text()).toBe('No veterinarians with this specialty');
      });
  });

  it('ignores a vets response that arrives after another specialty was chosen', () => {
    let resolveSlow;
    return renderPage().then(wrapper => {
      fetchMock.mockImplementationOnce(() => new Promise(resolve => { resolveSlow = resolve; }));
      const slow = selectSpecialty(wrapper, 'surgery');
      return selectSpecialty(wrapper, 'radiology')
        .then(() => {
          resolveSlow(new fetchMock.Response(JSON.stringify([DOUGLAS]), { status: 200 }));
          return slow;
        })
        .then(() => {
          expect(vetNames(wrapper)).toEqual(['Helen Leary']);
        });
    });
  });
});

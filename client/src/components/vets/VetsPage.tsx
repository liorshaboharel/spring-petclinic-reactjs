import * as React from 'react';

import { url } from '../../util';

import { ISpecialty, IVet } from '../../types';

/** Value of the "All" option of the specialty filter */
const ALL_SPECIALTIES = '';

/** URL of the vets list, filtered by the given specialty name unless it is ALL_SPECIALTIES */
export const vetsUrl = (specialty: string): string =>
  url(specialty === ALL_SPECIALTIES ? 'api/vets' : 'api/vets?specialty=' + encodeURIComponent(specialty));

interface IVetsPageState {
  vets: IVet[];
  specialties: ISpecialty[];
  selectedSpecialty: string;
}

export default class VetsPage extends React.Component<void, IVetsPageState> {
  constructor() {
    super();

    this.state = { vets: [], specialties: [], selectedSpecialty: ALL_SPECIALTIES };
    this.onSpecialtyChange = this.onSpecialtyChange.bind(this);
  }

  componentDidMount() {
    fetch(url('api/specialties'))
      .then(response => response.json())
      .then(specialties => this.setState({ specialties } as IVetsPageState));

    return this.fetchVets(ALL_SPECIALTIES);
  }

  onSpecialtyChange(event) {
    const selectedSpecialty = event.target.value;
    this.setState({ selectedSpecialty } as IVetsPageState);
    return this.fetchVets(selectedSpecialty);
  }

  fetchVets(specialty: string) {
    return fetch(vetsUrl(specialty))
      .then(response => response.json())
      .then(vets => {
        // ignore a response that arrives after the user picked another specialty
        if (specialty === this.state.selectedSpecialty) {
          this.setState({ vets } as IVetsPageState);
        }
      });
  }

  render() {
    const { vets, specialties, selectedSpecialty } = this.state;

    if (!vets) {
      return <h2>Veterinarians</h2>;
    }

    return (
      <span>
        <h2>Veterinarians</h2>
        <div className='form-inline' style={{ marginBottom: 10 }}>
          <div className='form-group'>
            <label htmlFor='specialty-filter' className='control-label'>Specialty</label>
            {' '}
            <select id='specialty-filter' className='form-control' value={selectedSpecialty} onChange={this.onSpecialtyChange}>
              <option value={ALL_SPECIALTIES}>All</option>
              {specialties.map(specialty => <option key={specialty.id} value={specialty.name}>{specialty.name}</option>)}
            </select>
          </div>
        </div>
        {vets.length === 0 && selectedSpecialty !== ALL_SPECIALTIES ?
          <p className='no-vets'>No veterinarians with this specialty</p> :
          <table className='table table-striped'>
            <thead>
              <tr>
                <th>Name</th>
                <th>Specialties</th>
              </tr>
            </thead>
            <tbody>
              {vets.map(vet => (
                <tr key={vet.id}>
                  <td>{vet.firstName} {vet.lastName}</td>
                  <td>{vet.specialties.length > 0 ? vet.specialties.map(specialty => specialty.name).join(', ') : 'none'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        }
      </span>
    );
  }
}

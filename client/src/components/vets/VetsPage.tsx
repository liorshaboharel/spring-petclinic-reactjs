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
  loadError: boolean;
}

/** JSON body of a successful response; rejects for an HTTP error status */
const json = (response: Response): Promise<any> =>
  response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status} for ${response.url}`));

export default class VetsPage extends React.Component<void, IVetsPageState> {
  constructor() {
    super();

    this.state = { vets: [], specialties: [], selectedSpecialty: ALL_SPECIALTIES, loadError: false };
    this.onSpecialtyChange = this.onSpecialtyChange.bind(this);
  }

  componentDidMount() {
    fetch(url('api/specialties'))
      .then(json)
      // without the specialties, the filter just offers "All"
      .then(specialties => this.setState({ specialties: Array.isArray(specialties) ? specialties : [] } as IVetsPageState))
      .catch(error => console.error('Could not load the specialties', error));

    return this.fetchVets(ALL_SPECIALTIES);
  }

  onSpecialtyChange(event) {
    const selectedSpecialty = event.target.value;
    this.setState({ selectedSpecialty } as IVetsPageState);
    return this.fetchVets(selectedSpecialty);
  }

  fetchVets(specialty: string) {
    // ignore a response that arrives after the user picked another specialty
    const isCurrent = () => specialty === this.state.selectedSpecialty;
    return fetch(vetsUrl(specialty))
      .then(json)
      .then(vets => {
        if (isCurrent()) {
          this.setState({ vets, loadError: false } as IVetsPageState);
        }
      })
      .catch(error => {
        console.error('Could not load the veterinarians', error);
        if (isCurrent()) {
          this.setState({ vets: [], loadError: true } as IVetsPageState);
        }
      });
  }

  render() {
    const { vets, specialties, selectedSpecialty, loadError } = this.state;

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
        {loadError ?
          <p className='text-danger load-error'>The veterinarians could not be loaded.</p> :
          vets.length === 0 && selectedSpecialty !== ALL_SPECIALTIES ?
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

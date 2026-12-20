import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OfertaIa } from './oferta-ia';

describe('OfertaIa', () => {
  let component: OfertaIa;
  let fixture: ComponentFixture<OfertaIa>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OfertaIa]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OfertaIa);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

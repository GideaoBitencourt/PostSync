import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SuporteChat } from './suporte-chat';

describe('SuporteChat', () => {
  let component: SuporteChat;
  let fixture: ComponentFixture<SuporteChat>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SuporteChat]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SuporteChat);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
